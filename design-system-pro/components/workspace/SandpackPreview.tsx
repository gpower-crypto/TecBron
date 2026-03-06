/**
 * SandpackPreview — iframe srcdoc renderer
 *
 * Renders generated TypeScript/JSX code as a live preview by:
 *  1. Preprocessing files (strip Vite configs, rewrite @/ imports, inject stubs)
 *  2. Transpiling every file (TypeScript + JSX → CommonJS) via Babel standalone in the browser
 *  3. Embedding all transpiled modules in an <iframe srcdoc> document
 *  4. Loading external packages (react, react-dom, etc.) from esm.sh inside the iframe
 *  5. Running a custom CommonJS require() runtime to bootstrap the app
 *  6. Tailwind CSS from CDN — works 100% reliably in the iframe's own <head>
 *
 * Why not Sandpack: Sandpack's CRA bundler is fundamentally incompatible with
 * Vite-style generated projects (template mismatch, Tailwind build tools crash browser,
 * and persistent TIME_OUT errors).
 *
 * Why Babel not Sucrase/esbuild:
 * - Sucrase: doesn't properly support React 19's automatic JSX runtime (emits helper calls)
 * - esbuild: Node.js-only, cannot run in browser
 * - Babel standalone: runs in browser, full React 19 support
 */

import React, { useMemo, useState, useCallback } from 'react';
import * as Babel from '@babel/standalone';
import { MonitorPlay, RefreshCw } from 'lucide-react';
import { cn } from '../../lib/utils';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface SandpackFileMap {
  [path: string]: { code: string; hidden?: boolean };
}

interface SandpackPreviewProps {
  files: SandpackFileMap;
  viewportSize: 'mobile' | 'tablet' | 'desktop';
  showEditor?: boolean;
  className?: string;
  onError?: (error: { message: string; stack?: string; type: 'runtime' | 'async' | 'bootstrap' }) => void;
}

// ─── Preprocessor constants ───────────────────────────────────────────────────

/** Vite-specific files that aren't needed for browser preview */
const STRIP_FILES = new Set([
  '/index.html', '/vite.config.ts', '/vite.config.js',
  '/tailwind.config.js', '/tailwind.config.ts',
  '/postcss.config.js', '/postcss.config.cjs',
  '/tsconfig.json', '/tsconfig.node.json',
  '/vite-env.d.ts', '/src/vite-env.d.ts',
]);


/**
 * Lightweight shadcn/ui stubs — pure React + Tailwind, NO radix-ui deps.
 * Injected for any path that doesn't already exist in the generated files.
 */
const SHADCN_STUBS: Record<string, string> = {
  '/src/lib/utils.ts': `import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
export function cn(...inputs: ClassValue[]) { return twMerge(clsx(inputs)) }`,

  '/src/components/ui/button.tsx': `import React from 'react'
import { cn } from '@/lib/utils'
type V='default'|'destructive'|'outline'|'secondary'|'ghost'|'link'
type S='default'|'sm'|'lg'|'icon'
const v:Record<V,string>={default:'bg-primary text-primary-foreground hover:bg-primary/90',destructive:'bg-destructive text-destructive-foreground hover:bg-destructive/90',outline:'border border-input bg-background hover:bg-accent hover:text-accent-foreground',secondary:'bg-secondary text-secondary-foreground hover:bg-secondary/80',ghost:'hover:bg-accent hover:text-accent-foreground',link:'text-primary underline-offset-4 hover:underline'}
const s:Record<S,string>={default:'h-10 px-4 py-2',sm:'h-9 rounded-md px-3',lg:'h-11 rounded-md px-8',icon:'h-10 w-10'}
export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>{variant?:V;size?:S}
export const Button=React.forwardRef<HTMLButtonElement,ButtonProps>(({className,variant='default',size='default',...p},ref)=><button ref={ref} className={cn('inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50',v[variant],s[size],className)} {...p}/>)
Button.displayName='Button'`,

  '/src/components/ui/input.tsx': `import React from 'react'
import { cn } from '@/lib/utils'
export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement>{}
export const Input=React.forwardRef<HTMLInputElement,InputProps>(({className,type,...p},ref)=><input type={type} ref={ref} className={cn('flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50',className)} {...p}/>)
Input.displayName='Input'`,

  '/src/components/ui/label.tsx': `import React from 'react'
import { cn } from '@/lib/utils'
export interface LabelProps extends React.LabelHTMLAttributes<HTMLLabelElement>{}
export const Label=React.forwardRef<HTMLLabelElement,LabelProps>(({className,...p},ref)=><label ref={ref} className={cn('text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70',className)} {...p}/>)
Label.displayName='Label'`,

  '/src/components/ui/checkbox.tsx': `import React,{useState} from 'react'
import { cn } from '@/lib/utils'
export interface CheckboxProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>,'onChange'>{onCheckedChange?:(v:boolean)=>void;checked?:boolean}
export const Checkbox=React.forwardRef<HTMLInputElement,CheckboxProps>(({className,onCheckedChange,checked,defaultChecked,...p},ref)=>{
  const [v,setV]=useState(checked??defaultChecked??false)
  const val=checked!==undefined?checked:v
  return <input type="checkbox" ref={ref} checked={val} onChange={e=>{if(checked===undefined)setV(e.target.checked);onCheckedChange?.(e.target.checked)}} className={cn('h-4 w-4 rounded border-primary text-primary focus:ring-ring',className)} {...p}/>
})
Checkbox.displayName='Checkbox'`,

  '/src/components/ui/card.tsx': `import React from 'react'
import { cn } from '@/lib/utils'
export const Card=React.forwardRef<HTMLDivElement,React.HTMLAttributes<HTMLDivElement>>(({className,...p},ref)=><div ref={ref} className={cn('rounded-lg border bg-card text-card-foreground shadow-sm',className)} {...p}/>)
Card.displayName='Card'
export const CardHeader=React.forwardRef<HTMLDivElement,React.HTMLAttributes<HTMLDivElement>>(({className,...p},ref)=><div ref={ref} className={cn('flex flex-col space-y-1.5 p-6',className)} {...p}/>)
CardHeader.displayName='CardHeader'
export const CardTitle=React.forwardRef<HTMLHeadingElement,React.HTMLAttributes<HTMLHeadingElement>>(({className,...p},ref)=><h3 ref={ref} className={cn('text-2xl font-semibold leading-none tracking-tight',className)} {...p}/>)
CardTitle.displayName='CardTitle'
export const CardDescription=React.forwardRef<HTMLParagraphElement,React.HTMLAttributes<HTMLParagraphElement>>(({className,...p},ref)=><p ref={ref} className={cn('text-sm text-muted-foreground',className)} {...p}/>)
CardDescription.displayName='CardDescription'
export const CardContent=React.forwardRef<HTMLDivElement,React.HTMLAttributes<HTMLDivElement>>(({className,...p},ref)=><div ref={ref} className={cn('p-6 pt-0',className)} {...p}/>)
CardContent.displayName='CardContent'
export const CardFooter=React.forwardRef<HTMLDivElement,React.HTMLAttributes<HTMLDivElement>>(({className,...p},ref)=><div ref={ref} className={cn('flex items-center p-6 pt-0',className)} {...p}/>)
CardFooter.displayName='CardFooter'`,

  '/src/components/ui/badge.tsx': `import React from 'react'
import { cn } from '@/lib/utils'
type V='default'|'secondary'|'destructive'|'outline'
const v:Record<V,string>={default:'border-transparent bg-primary text-primary-foreground hover:bg-primary/80',secondary:'border-transparent bg-secondary text-secondary-foreground hover:bg-secondary/80',destructive:'border-transparent bg-destructive text-destructive-foreground hover:bg-destructive/80',outline:'text-foreground'}
export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement>{variant?:V}
export function Badge({className,variant='default',...p}:BadgeProps){return <div className={cn('inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2',v[variant],className)} {...p}/>}`,

  '/src/components/ui/separator.tsx': `import React from 'react'
import { cn } from '@/lib/utils'
export interface SeparatorProps extends React.HTMLAttributes<HTMLDivElement>{orientation?:'horizontal'|'vertical';decorative?:boolean}
export const Separator=React.forwardRef<HTMLDivElement,SeparatorProps>(({className,orientation='horizontal',decorative=true,...p},ref)=><div ref={ref} role={decorative?'none':'separator'} className={cn('shrink-0 bg-border',orientation==='horizontal'?'h-[1px] w-full':'h-full w-[1px]',className)} {...p}/>)
Separator.displayName='Separator'`,

  '/src/components/ui/textarea.tsx': `import React from 'react'
import { cn } from '@/lib/utils'
export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement>{}
export const Textarea=React.forwardRef<HTMLTextAreaElement,TextareaProps>(({className,...p},ref)=><textarea ref={ref} className={cn('flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50',className)} {...p}/>)
Textarea.displayName='Textarea'`,

  '/src/components/ui/select.tsx': `import React from 'react'
import { cn } from '@/lib/utils'
interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement>{onValueChange?:(v:string)=>void}
export const Select=({children,onValueChange,value,defaultValue,...p}:SelectProps&{children?:React.ReactNode})=><select value={value} defaultValue={defaultValue} onChange={e=>onValueChange?.(e.target.value)} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring disabled:cursor-not-allowed disabled:opacity-50" {...p}>{children}</select>
export const SelectTrigger=({className,children,...p}:React.HTMLAttributes<HTMLDivElement>)=><div className={cn('flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm',className)} {...p}>{children}<span>▾</span></div>
export const SelectValue=({placeholder}:{placeholder?:string})=><span className="text-muted-foreground">{placeholder}</span>
export const SelectContent=({children,...p}:{children?:React.ReactNode})=><div {...p}>{children}</div>
export const SelectItem=({value,children,...p}:{value:string;children?:React.ReactNode})=><option value={value}>{children}</option>
export const SelectGroup=({children}:{children?:React.ReactNode})=><>{children}</>
export const SelectLabel=({children}:{children?:React.ReactNode})=><>{children}</>`,

  '/src/components/ui/avatar.tsx': `import React from 'react'
import { cn } from '@/lib/utils'
export const Avatar=React.forwardRef<HTMLDivElement,React.HTMLAttributes<HTMLDivElement>>(({className,...p},ref)=><div ref={ref} className={cn('relative flex h-10 w-10 shrink-0 overflow-hidden rounded-full',className)} {...p}/>)
Avatar.displayName='Avatar'
export const AvatarImage=React.forwardRef<HTMLImageElement,React.ImgHTMLAttributes<HTMLImageElement>>(({className,...p},ref)=><img ref={ref} className={cn('aspect-square h-full w-full',className)} {...p}/>)
AvatarImage.displayName='AvatarImage'
export const AvatarFallback=React.forwardRef<HTMLDivElement,React.HTMLAttributes<HTMLDivElement>>(({className,...p},ref)=><div ref={ref} className={cn('flex h-full w-full items-center justify-center rounded-full bg-muted',className)} {...p}/>)
AvatarFallback.displayName='AvatarFallback'`,

  '/src/components/ui/tabs.tsx': `import React,{createContext,useContext,useState} from 'react'
import { cn } from '@/lib/utils'
const C=createContext<{v:string;set:(v:string)=>void}>({v:'',set:()=>{}})
export const Tabs=({defaultValue='',value:ctrl,onValueChange,children,className,...p}:{defaultValue?:string;value?:string;onValueChange?:(v:string)=>void;children?:React.ReactNode;className?:string})=>{
  const [v,setV]=useState(ctrl??defaultValue)
  const controlled=ctrl!==undefined
  return <C.Provider value={{v:controlled?ctrl!:v,set:x=>{if(!controlled)setV(x);onValueChange?.(x)}}}><div className={className} {...p}>{children}</div></C.Provider>
}
export const TabsList=({className,...p}:React.HTMLAttributes<HTMLDivElement>)=><div className={cn('inline-flex h-10 items-center justify-center rounded-md bg-muted p-1 text-muted-foreground',className)} {...p}/>
export const TabsTrigger=({value,className,...p}:{value:string}&React.ButtonHTMLAttributes<HTMLButtonElement>)=>{const{v,set}=useContext(C);return<button onClick={()=>set(value)} className={cn('inline-flex items-center justify-center whitespace-nowrap rounded-sm px-3 py-1.5 text-sm font-medium transition-all disabled:pointer-events-none disabled:opacity-50',v===value?'bg-background text-foreground shadow-sm':'',className)} {...p}/>}
export const TabsContent=({value,className,...p}:{value:string}&React.HTMLAttributes<HTMLDivElement>)=>{const{v}=useContext(C);if(v!==value)return null;return<div className={cn('mt-2',className)} {...p}/>}`,

  '/src/components/ui/switch.tsx': `import React,{useState} from 'react'
import { cn } from '@/lib/utils'
export interface SwitchProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>,'onChange'>{checked?:boolean;onCheckedChange?:(v:boolean)=>void;defaultChecked?:boolean}
export const Switch=React.forwardRef<HTMLButtonElement,SwitchProps>(({className,checked:ctrl,onCheckedChange,defaultChecked=false,...p},ref)=>{
  const [v,setV]=useState(ctrl??defaultChecked)
  const val=ctrl!==undefined?ctrl:v
  return<button type="button" ref={ref} role="switch" aria-checked={val} onClick={()=>{const n=!val;if(ctrl===undefined)setV(n);onCheckedChange?.(n)}} className={cn('peer inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50',val?'bg-primary':'bg-input',className)} {...p}><span className={cn('pointer-events-none block h-5 w-5 rounded-full bg-background shadow-lg ring-0 transition-transform',val?'translate-x-5':'translate-x-0')}/></button>
})
Switch.displayName='Switch'`,

  '/src/components/ui/dialog.tsx': `import React,{createContext,useContext,useState} from 'react'
import { cn } from '@/lib/utils'
const C=createContext<{open:boolean;set:(v:boolean)=>void}>({open:false,set:()=>{}})
export const Dialog=({children,open:ctrl,onOpenChange}:{children?:React.ReactNode;open?:boolean;onOpenChange?:(v:boolean)=>void})=>{
  const [open,setOpen]=useState(ctrl??false)
  return <C.Provider value={{open:ctrl!==undefined?ctrl!:open,set:v=>{setOpen(v);onOpenChange?.(v)}}}>{children}</C.Provider>
}
export const DialogTrigger=({children,asChild,...p}:{children?:React.ReactNode;asChild?:boolean})=>{const{set}=useContext(C);return<div onClick={()=>set(true)} style={{display:'contents'}}>{children}</div>}
export const DialogContent=({className,children,...p}:React.HTMLAttributes<HTMLDivElement>)=>{
  const {open,set}=useContext(C)
  if(!open)return null
  return<div className="fixed inset-0 z-50 flex items-center justify-center"><div className="fixed inset-0 bg-black/80" onClick={()=>set(false)}/><div className={cn('relative z-50 grid w-full max-w-lg gap-4 border bg-background p-6 shadow-lg rounded-lg',className)} {...p}><button className="absolute right-4 top-4 rounded-sm opacity-70 hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2" onClick={()=>set(false)}>✕</button>{children}</div></div>
}
export const DialogHeader=({className,...p}:React.HTMLAttributes<HTMLDivElement>)=><div className={cn('flex flex-col space-y-1.5 text-center sm:text-left',className)} {...p}/>
export const DialogFooter=({className,...p}:React.HTMLAttributes<HTMLDivElement>)=><div className={cn('flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2',className)} {...p}/>
export const DialogTitle=React.forwardRef<HTMLHeadingElement,React.HTMLAttributes<HTMLHeadingElement>>(({className,...p},ref)=><h2 ref={ref} className={cn('text-lg font-semibold leading-none tracking-tight',className)} {...p}/>)
DialogTitle.displayName='DialogTitle'
export const DialogDescription=React.forwardRef<HTMLParagraphElement,React.HTMLAttributes<HTMLParagraphElement>>(({className,...p},ref)=><p ref={ref} className={cn('text-sm text-muted-foreground',className)} {...p}/>)
DialogDescription.displayName='DialogDescription'`,

  '/src/components/ui/dropdown-menu.tsx': `import React,{createContext,useContext,useState,useRef,useEffect} from 'react'
import { cn } from '@/lib/utils'
const C=createContext<{open:boolean;set:(v:boolean)=>void}>({open:false,set:()=>{}})
export const DropdownMenu=({children}:{children?:React.ReactNode})=>{
  const [open,setOpen]=useState(false)
  const ref=useRef<HTMLDivElement>(null)
  useEffect(()=>{const h=(e:MouseEvent)=>{if(ref.current&&!ref.current.contains(e.target as Node))setOpen(false)};document.addEventListener('mousedown',h);return()=>document.removeEventListener('mousedown',h)},[])
  return<C.Provider value={{open,set:setOpen}}><div ref={ref} style={{position:'relative',display:'inline-block'}}>{children}</div></C.Provider>
}
export const DropdownMenuTrigger=({children,asChild,...p}:{children?:React.ReactNode;asChild?:boolean})=>{const{set,open}=useContext(C);return<div onClick={()=>set(!open)} style={{display:'contents'}}>{children}</div>}
export const DropdownMenuContent=({className,children,align='end',...p}:React.HTMLAttributes<HTMLDivElement>&{align?:string})=>{const{open}=useContext(C);if(!open)return null;return<div className={cn('absolute z-50 min-w-[8rem] overflow-hidden rounded-md border bg-popover p-1 text-popover-foreground shadow-md animate-in',align==='end'?'right-0':'left-0',className)} style={{top:'calc(100% + 4px)'}} {...p}>{children}</div>}
export const DropdownMenuItem=({className,inset,...p}:React.HTMLAttributes<HTMLDivElement>&{inset?:boolean})=>{const{set}=useContext(C);return<div onClick={()=>set(false)} className={cn('relative flex cursor-pointer select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none transition-colors hover:bg-accent hover:text-accent-foreground',inset&&'pl-8',className)} {...p}/>}
export const DropdownMenuLabel=({className,inset,...p}:React.HTMLAttributes<HTMLDivElement>&{inset?:boolean})=><div className={cn('px-2 py-1.5 text-sm font-semibold',inset&&'pl-8',className)} {...p}/>
export const DropdownMenuSeparator=({className,...p}:React.HTMLAttributes<HTMLDivElement>)=><div className={cn('-mx-1 my-1 h-px bg-muted',className)} {...p}/>
export const DropdownMenuGroup=({children}:{children?:React.ReactNode})=><>{children}</>`,

  '/src/components/ui/progress.tsx': `import React from 'react'
import { cn } from '@/lib/utils'
export const Progress=React.forwardRef<HTMLDivElement,React.HTMLAttributes<HTMLDivElement>&{value?:number}>(({className,value=0,...p},ref)=><div ref={ref} className={cn('relative h-4 w-full overflow-hidden rounded-full bg-secondary',className)} {...p}><div className="h-full w-full flex-1 bg-primary transition-all" style={{transform:\`translateX(-\${100-(value??0)}%)\`}}/></div>)
Progress.displayName='Progress'`,

  '/src/components/ui/scroll-area.tsx': `import React from 'react'
import { cn } from '@/lib/utils'
export const ScrollArea=React.forwardRef<HTMLDivElement,React.HTMLAttributes<HTMLDivElement>>(({className,children,...p},ref)=><div ref={ref} className={cn('relative overflow-hidden',className)} {...p}><div className="h-full w-full overflow-auto">{children}</div></div>)
ScrollArea.displayName='ScrollArea'
export const ScrollBar=()=>null`,

  '/src/components/ui/sheet.tsx': `import React,{createContext,useContext,useState} from 'react'
import { cn } from '@/lib/utils'
const SC=createContext({open:false,set:function(v){}})
export const Sheet=({children,open:ctrl,onOpenChange})=>{
  const [open,setOpen]=useState(ctrl??false)
  const o=ctrl!==undefined?ctrl:open
  return <SC.Provider value={{open:o,set:function(v){setOpen(v);if(onOpenChange)onOpenChange(v)}}}>{children}</SC.Provider>
}
export const SheetTrigger=({children,asChild,...p})=>{const{set}=useContext(SC);return <div onClick={()=>set(true)} style={{display:'contents'}}>{children}</div>}
export const SheetClose=({children,...p})=>{const{set}=useContext(SC);return <button onClick={()=>set(false)} {...p}>{children}</button>}
export const SheetContent=({className,children,side,...p})=>{
  const {open,set}=useContext(SC)
  if(!open)return null
  return (
    <div className="fixed inset-0 z-50 flex">
      <div className="fixed inset-0 bg-black/50" onClick={()=>set(false)}/>
      <div className={cn('relative ml-auto h-full w-3/4 max-w-sm bg-background shadow-lg overflow-y-auto',className)} {...p}>{children}</div>
    </div>
  )
}
export const SheetHeader=({className,...p})=><div className={cn('flex flex-col space-y-2 p-6 pb-4',className)} {...p}/>
export const SheetFooter=({className,...p})=><div className={cn('flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2 p-6',className)} {...p}/>
export const SheetTitle=React.forwardRef(({className,...p},ref)=><h2 ref={ref} className={cn('text-lg font-semibold',className)} {...p}/>)
SheetTitle.displayName='SheetTitle'
export const SheetDescription=React.forwardRef(({className,...p},ref)=><p ref={ref} className={cn('text-sm text-muted-foreground',className)} {...p}/>)
SheetDescription.displayName='SheetDescription'`,

  '/src/components/ui/table.tsx': `import React from 'react'
import { cn } from '@/lib/utils'
export const Table=React.forwardRef<HTMLTableElement,React.HTMLAttributes<HTMLTableElement>>(({className,...p},ref)=><div className="relative w-full overflow-auto"><table ref={ref} className={cn('w-full caption-bottom text-sm',className)} {...p}/></div>)
Table.displayName='Table'
export const TableHeader=React.forwardRef<HTMLTableSectionElement,React.HTMLAttributes<HTMLTableSectionElement>>(({className,...p},ref)=><thead ref={ref} className={cn('[&_tr]:border-b',className)} {...p}/>)
TableHeader.displayName='TableHeader'
export const TableBody=React.forwardRef<HTMLTableSectionElement,React.HTMLAttributes<HTMLTableSectionElement>>(({className,...p},ref)=><tbody ref={ref} className={cn('[&_tr:last-child]:border-0',className)} {...p}/>)
TableBody.displayName='TableBody'
export const TableRow=React.forwardRef<HTMLTableRowElement,React.HTMLAttributes<HTMLTableRowElement>>(({className,...p},ref)=><tr ref={ref} className={cn('border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted',className)} {...p}/>)
TableRow.displayName='TableRow'
export const TableHead=React.forwardRef<HTMLTableCellElement,React.ThHTMLAttributes<HTMLTableCellElement>>(({className,...p},ref)=><th ref={ref} className={cn('h-12 px-4 text-left align-middle font-medium text-muted-foreground [&:has([role=checkbox])]:pr-0',className)} {...p}/>)
TableHead.displayName='TableHead'
export const TableCell=React.forwardRef<HTMLTableCellElement,React.TdHTMLAttributes<HTMLTableCellElement>>(({className,...p},ref)=><td ref={ref} className={cn('p-4 align-middle [&:has([role=checkbox])]:pr-0',className)} {...p}/>)
TableCell.displayName='TableCell'`,
};

/** Safe CSS variables (no @tailwind/@apply — those can't run in browser).
 *  Tailwind utility classes come from the CDN script in the iframe <head>. */
const SAFE_INDEX_CSS = `:root {
  --background: 0 0% 100%;
  --foreground: 222.2 84% 4.9%;
  --card: 0 0% 100%;
  --card-foreground: 222.2 84% 4.9%;
  --popover: 0 0% 100%;
  --popover-foreground: 222.2 84% 4.9%;
  --primary: 222.2 47.4% 11.2%;
  --primary-foreground: 210 40% 98%;
  --secondary: 210 40% 96.1%;
  --secondary-foreground: 222.2 47.4% 11.2%;
  --muted: 210 40% 96.1%;
  --muted-foreground: 215.4 16.3% 46.9%;
  --accent: 210 40% 96.1%;
  --accent-foreground: 222.2 47.4% 11.2%;
  --destructive: 0 84.2% 60.2%;
  --destructive-foreground: 210 40% 98%;
  --border: 214.3 31.8% 91.4%;
  --input: 214.3 31.8% 91.4%;
  --ring: 222.2 84% 4.9%;
  --radius: 0.5rem;
}
.dark {
  --background: 222.2 84% 4.9%;
  --foreground: 210 40% 98%;
  --card: 222.2 84% 4.9%;
  --card-foreground: 210 40% 98%;
  --popover: 222.2 84% 4.9%;
  --popover-foreground: 210 40% 98%;
  --primary: 210 40% 98%;
  --primary-foreground: 222.2 47.4% 11.2%;
  --secondary: 217.2 32.6% 17.5%;
  --secondary-foreground: 210 40% 98%;
  --muted: 217.2 32.6% 17.5%;
  --muted-foreground: 215 20.2% 65.1%;
  --accent: 217.2 32.6% 17.5%;
  --accent-foreground: 210 40% 98%;
  --destructive: 0 62.8% 30.6%;
  --destructive-foreground: 210 40% 98%;
  --border: 217.2 32.6% 17.5%;
  --input: 217.2 32.6% 17.5%;
  --ring: 212.7 26.8% 83.9%;
}
*, *::before, *::after { box-sizing: border-box; border-width: 0; border-style: solid; border-color: hsl(var(--border)); }
body { margin: 0; background-color: hsl(var(--background)); color: hsl(var(--foreground)); font-family: ui-sans-serif, system-ui, sans-serif; }
`;

// ─── @/ import rewriter ───────────────────────────────────────────────────────
// Transforms `@/foo/bar` to a real relative path so we don't rely on
// bundler alias support.

function atToRelative(atPath: string, fileDir: string): string {
  const fromParts = fileDir.split('/').filter(Boolean);
  const toParts   = `/src/${atPath}`.split('/').filter(Boolean);

  let common = 0;
  while (common < fromParts.length && common < toParts.length && fromParts[common] === toParts[common]) {
    common++;
  }

  const ups   = fromParts.length - common;
  const downs = toParts.slice(common);
  const rel   = [...Array(ups).fill('..'), ...downs].join('/');
  return ups === 0 ? `./${rel}` : rel;
}

function rewriteAtImports(code: string, filePath: string): string {
  const dir = filePath.replace(/\/[^/]+$/, '') || '/';
  return code.replace(
    /from\s+(['"])@\/([^'"]+)\1/g,
    (_m, q, p) => `from ${q}${atToRelative(p, dir)}${q}`,
  );
}

function preprocessFiles(raw: SandpackFileMap, initialRoute = '/'): SandpackFileMap {
  const files: SandpackFileMap = {};

  for (const [p, entry] of Object.entries(raw)) {
    if (STRIP_FILES.has(p)) continue;

    // Extract runtime deps from generated package.json; don't pass the file itself
    if (p === '/package.json') {
      continue; // deps handled via ESM_PKGS in iframe
    }

    // Replace index.css with a safe version (no @tailwind / @apply)
    if (p === '/src/index.css') {
      files[p] = { code: SAFE_INDEX_CSS };
      continue;
    }

    files[p] = entry;
  }

  // Vite entry → standard entry name
  if (files['/src/main.tsx'] && !files['/src/index.tsx']) {
    files['/src/index.tsx'] = { ...files['/src/main.tsx'], hidden: true };
    delete files['/src/main.tsx'];
  }

  // Inject a root /App.tsx bridge if only /src/App.tsx exists
  // (for compatibility with any tooling that imports from root)
  if (!files['/App.tsx']) {
    const srcTarget = files['/src/App.tsx'] ? './src/App'
      : files['/src/index.tsx'] ? './src/index'
      : null;
    if (srcTarget) {
      files['/App.tsx'] = { code: `export { default } from '${srcTarget}'`, hidden: true };
    }
  }

  // Always inject lightweight shadcn/ui stubs — the real installed files use
  // @radix-ui/* packages which aren't available in the iframe context.
  for (const [stubPath, stubCode] of Object.entries(SHADCN_STUBS)) {
    files[stubPath] = { code: stubCode, hidden: true };
  }

  // Scan every file for `from '@/components/X'` imports.
  // If the agent wrote a page importing a custom component it never created,
  // inject a passthrough stub so the preview doesn't crash.
  const AT_COMP_RE = /from\s+['"]@\/components\/([^/'"]+)['"]/g;
  for (const entry of Object.values(files)) {
    AT_COMP_RE.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = AT_COMP_RE.exec(entry.code)) !== null) {
      const name = m[1];
      const stubPath = `/src/components/${name}.tsx`;
      if (!files[stubPath]) {
        files[stubPath] = {
          code: `import React from 'react';
export function ${name}(props: React.HTMLAttributes<HTMLDivElement>) {
  return <div {...props} />;
}
export default ${name};`,
          hidden: true,
        };
      }
    }
  }

  // Rewrite all @/ imports to relative paths
  for (const [filePath, entry] of Object.entries(files)) {
    if (entry.code.includes('@/')) {
      files[filePath] = { ...entry, code: rewriteAtImports(entry.code, filePath) };
    }
  }

  // Replace BrowserRouter / HashRouter with MemoryRouter.
  // In the iframe the URL is "about:srcdoc" so window.location.pathname = "srcdoc",
  // not "/" — BrowserRouter finds no matching routes and renders nothing.
  // MemoryRouter uses initialEntries so the preview starts at the requested route.
  const safeRoute = (initialRoute || '/').replace(/"/g, '');
  for (const [filePath, entry] of Object.entries(files)) {
    if (/\b(BrowserRouter|HashRouter)\b/.test(entry.code)) {
      files[filePath] = {
        ...entry,
        code: entry.code
          .replace(/\b(BrowserRouter|HashRouter)\b/g, 'MemoryRouter')
          .replace(/<MemoryRouter(\s[^>]*)?>/, `<MemoryRouter initialEntries={["${safeRoute}"]}>`),
      };
    }
  }

  // If the project uses react-router-dom but has no Router wrapper anywhere,
  // inject MemoryRouter into the entry file. This handles the common pattern
  // where App.tsx uses <Routes> but main.tsx doesn't include <BrowserRouter>.
  const usesRRD = Object.values(files).some(f =>
    /from\s+['"]react-router-dom['"]/.test(f.code)
  );
  const hasRouter = Object.values(files).some(f =>
    /\b(MemoryRouter|BrowserRouter|HashRouter|RouterProvider)\b/.test(f.code)
  );
  if (usesRRD && !hasRouter) {
    const entryKey = files['/src/index.tsx'] ? '/src/index.tsx' : '/src/main.tsx';
    if (files[entryKey]) {
      let code = files[entryKey].code;
      // Prepend MemoryRouter import
      code = `import { MemoryRouter } from 'react-router-dom';\n` + code;
      // Wrap <App /> (with optional props/self-closing) in MemoryRouter
      code = code.replace(/(<App(?:\s[^>]*)?\s*\/>)/g, `<MemoryRouter initialEntries={["${safeRoute}"]}>$1</MemoryRouter>`);
      files[entryKey] = { ...files[entryKey], code };
    }
  }

  return files;
}

// ─── External packages (loaded from esm.sh inside the iframe) ─────────────────

const ESM_PKGS: Record<string, string> = {
  'react':                    'https://esm.sh/react@19',
  'react/jsx-runtime':        'https://esm.sh/react@19/jsx-runtime',
  'react/jsx-dev-runtime':    'https://esm.sh/react@19/jsx-dev-runtime',
  'react-dom':                'https://esm.sh/react-dom@19',
  'react-dom/client':         'https://esm.sh/react-dom@19/client',
  'react-router-dom':         'https://esm.sh/react-router-dom@7',
  'lucide-react':             'https://esm.sh/lucide-react',
  'clsx':                     'https://esm.sh/clsx',
  'tailwind-merge':           'https://esm.sh/tailwind-merge',
  'class-variance-authority': 'https://esm.sh/class-variance-authority',
  'zod':                      'https://esm.sh/zod@3',
  'react-hook-form':          'https://esm.sh/react-hook-form',
  '@hookform/resolvers':      'https://esm.sh/@hookform/resolvers@3',
  '@hookform/resolvers/zod':  'https://esm.sh/@hookform/resolvers@3/zod',
  // Radix UI primitives (for shadcn/ui components)
  // ?deps=react@19,react-dom@19 pins the React version so esm.sh bundles
  // each Radix package against the SAME React instance as the main app,
  // preventing "Cannot read properties of null (reading 'useRef')" errors.
  '@radix-ui/react-accordion':     'https://esm.sh/@radix-ui/react-accordion?deps=react@19,react-dom@19',
  '@radix-ui/react-alert-dialog':  'https://esm.sh/@radix-ui/react-alert-dialog?deps=react@19,react-dom@19',
  '@radix-ui/react-avatar':        'https://esm.sh/@radix-ui/react-avatar?deps=react@19,react-dom@19',
  '@radix-ui/react-checkbox':      'https://esm.sh/@radix-ui/react-checkbox?deps=react@19,react-dom@19',
  '@radix-ui/react-dialog':        'https://esm.sh/@radix-ui/react-dialog?deps=react@19,react-dom@19',
  '@radix-ui/react-dropdown-menu': 'https://esm.sh/@radix-ui/react-dropdown-menu?deps=react@19,react-dom@19',
  '@radix-ui/react-label':         'https://esm.sh/@radix-ui/react-label?deps=react@19,react-dom@19',
  '@radix-ui/react-popover':       'https://esm.sh/@radix-ui/react-popover?deps=react@19,react-dom@19',
  '@radix-ui/react-progress':      'https://esm.sh/@radix-ui/react-progress?deps=react@19,react-dom@19',
  '@radix-ui/react-scroll-area':   'https://esm.sh/@radix-ui/react-scroll-area?deps=react@19,react-dom@19',
  '@radix-ui/react-select':        'https://esm.sh/@radix-ui/react-select?deps=react@19,react-dom@19',
  '@radix-ui/react-separator':     'https://esm.sh/@radix-ui/react-separator?deps=react@19,react-dom@19',
  '@radix-ui/react-slider':        'https://esm.sh/@radix-ui/react-slider?deps=react@19,react-dom@19',
  '@radix-ui/react-slot':          'https://esm.sh/@radix-ui/react-slot?deps=react@19,react-dom@19',
  '@radix-ui/react-switch':        'https://esm.sh/@radix-ui/react-switch?deps=react@19,react-dom@19',
  '@radix-ui/react-tabs':          'https://esm.sh/@radix-ui/react-tabs?deps=react@19,react-dom@19',
  '@radix-ui/react-toast':         'https://esm.sh/@radix-ui/react-toast?deps=react@19,react-dom@19',
  '@radix-ui/react-tooltip':       'https://esm.sh/@radix-ui/react-tooltip?deps=react@19,react-dom@19',
};

// ─── Transpiler ───────────────────────────────────────────────────────────────

function safeTranspile(code: string, filePath: string): string {
  // CSS files: return an empty CommonJS module (styles applied via <style> tag / CDN)
  if (filePath.endsWith('.css')) {
    return '"use strict"; Object.defineProperty(exports,"__esModule",{value:true});';
  }
  try {
    // ✅ FIX: Use Babel standalone for React 19 automatic JSX runtime support
    // Babel runs in the browser (unlike esbuild which is Node.js-only)
    const result = Babel.transform(code, {
      filename: filePath,
      presets: [
        ['typescript', { allExtensions: true, isTSX: true }],
        ['react', {
          runtime: 'automatic',      // ✅ React 19 automatic JSX runtime
          development: true,          // ✅ Use dev runtime (jsxDEV)
          importSource: 'react'       // ✅ Import from react/jsx-dev-runtime
        }]
      ],
      // Output CommonJS for our custom __req runtime
      plugins: [
        ['transform-modules-commonjs', { strict: false }]
      ]
    });
    return result?.code || '';
  } catch (e: any) {
    const msg = String(e?.message ?? e).slice(0, 200);
    console.warn(`[Preview] transpile error in ${filePath}:`, msg);
    return `"use strict"; Object.defineProperty(exports,"__esModule",{value:true}); exports.default=function(){return null;};`;
  }
}

// ─── iframe document builder ──────────────────────────────────────────────────

function buildIframeDoc(files: SandpackFileMap): string {
  // Determine entry point
  const entryPath =
    files['/src/index.tsx'] ? '/src/index.tsx' :
    files['/src/main.tsx']  ? '/src/main.tsx'  :
    files['/src/App.tsx']   ? '/src/App.tsx'   :
    Object.keys(files).find(k => !files[k]?.hidden) ?? '/src/index.tsx';

  // Transpile all files to CommonJS
  const moduleMap: Record<string, string> = {};
  for (const [path, entry] of Object.entries(files)) {
    moduleMap[path] = safeTranspile(entry.code, path);
  }

  // JSON-encode the module map; escape </ sequences so they can't prematurely
  // close a </script> tag when embedded in HTML.
  const modulesJson = JSON.stringify(moduleMap).replace(/<\//g, '<\\/');
  const pkgsJson    = JSON.stringify(ESM_PKGS);
  const entryJson   = JSON.stringify(entryPath);

  // NOTE: In the template below, </script> and </style> inside the script body
  // are written without a closing slash at the start to avoid the HTML parser
  // treating them as tag closers. The actual closing tags are at the end.
  return `<!DOCTYPE html><html lang="en"><head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<script src="https://cdn.tailwindcss.com"><\/script>
<style>
${SAFE_INDEX_CSS}
<\/style>
</head><body>
<div id="root"></div>
<script type="module">
  const __ESM  = ${pkgsJson};
  const __MODS = ${modulesJson};
  const __ENTRY = ${entryJson};

  // ── 1. Load all external packages in parallel ────────────────────────────
  const __pkgNames = Object.keys(__ESM);
  const __pkgMods  = await Promise.all(
    __pkgNames.map(n => import(__ESM[n]).catch(e => { console.warn('[preview] failed to load', n, e); return {}; }))
  );
  const __ext = {};
  __pkgNames.forEach((n, i) => {
    const m = __pkgMods[i] || {};
    const spread = { ...m, __esModule: true };
    // If no default export, use the spread itself so "import X from pkg" -> X.method() works
    if (spread.default === undefined) spread.default = spread;
    __ext[n] = spread;
  });

  // Classic JSX runtime needs React globally (React.createElement)
  const __reactMod = __ext['react'];
  globalThis.React = (__reactMod.default && __reactMod.default.createElement)
    ? __reactMod.default
    : __reactMod;

  // ── 2. Create module factories from transpiled CommonJS source ───────────
  const __cache = new Map();
  const __facs  = new Map();

  for (const [path, src] of Object.entries(__MODS)) {
    try {
      // new Function avoids eval() and creates a proper function scope.
      // Each factory receives (module, exports, require) — standard CommonJS contract.
      __facs.set(path, new Function('module', 'exports', 'require', src));
    } catch (e) {
      console.warn('[preview] parse error in', path, e);
      __facs.set(path, function(m) { console.error('Broken module:', path); });
    }
  }

  // ── 3. Path resolver ─────────────────────────────────────────────────────
  function __resolve(id, fromDir) {
    // External package — return as-is for __ext lookup
    if (!id.startsWith('.') && !id.startsWith('/')) return id;

    const base  = id.startsWith('/') ? '' : (fromDir || '/');
    const parts = (base + '/' + id).split('/').filter(Boolean);
    const res   = [];
    for (const p of parts) {
      if (p === '..') res.pop();
      else if (p !== '.') res.push(p);
    }
    const resolved = '/' + res.join('/');
    // Try with various extensions / index variants
    for (const ext of ['', '.tsx', '.ts', '.jsx', '.js', '/index.tsx', '/index.ts', '/index.js']) {
      if (__facs.has(resolved + ext)) return resolved + ext;
    }
    return resolved;
  }

  // ── 4. CommonJS require() implementation ─────────────────────────────────

  // Normalize external ESM modules for CommonJS consumption
  function normalizeExternal(mod) {
    if (!mod) return { __esModule: true, default: null };
    if (mod.__esModule) return mod;
    // Wrap non-ESM module (shouldn't happen with esm.sh, but defensive)
    return { __esModule: true, default: mod, ...mod };
  }

  // Match external package by exact or prefix match (for deep imports)
  function matchExternal(id) {
    // Exact match
    if (__ext[id]) return __ext[id];

    // Prefix match for deep imports (e.g. @radix-ui/react-tabs/dist/index.mjs)
    const pkg = Object.keys(__ext).find(pkgName =>
      id === pkgName || id.startsWith(pkgName + "/")
    );
    if (pkg) return __ext[pkg];

    return null;
  }

  function __req(id, fromDir) {
    // Try to match external package (before resolution)
    let ext = matchExternal(id);
    if (ext) return normalizeExternal(ext);

    // Resolve path
    const resolved = __resolve(id, fromDir);

    // Try to match external package (after resolution - handles unusual paths)
    ext = matchExternal(resolved);
    if (ext) return normalizeExternal(ext);

    // Return from cache (handles circular dependencies)
    if (__cache.has(resolved)) return __cache.get(resolved);

    const factory = __facs.get(resolved);
    if (!factory) {
      console.warn('[require] module not found:', id, '->', resolved, 'from', fromDir);
      return { __esModule: true, default: null };
    }

    const mod = { exports: {} };
    // Pre-cache before executing to handle circular deps
    __cache.set(resolved, mod.exports);
    const dir = resolved.replace(/\\/[^\\/]+$/, '') || '/';
    factory(mod, mod.exports, dep => __req(dep, dir));
    // Update cache with final exports object
    __cache.set(resolved, mod.exports);
    return mod.exports;
  }

  // ── 5. Bootstrap ─────────────────────────────────────────────────────────
  window.onerror = (msg, _src, _line, _col, err) => {
    const text = String(err?.stack || msg).replace(/&/g, '&amp;').replace(/</g, '&lt;');
    const root = document.getElementById('root');
    if (root && !root.hasChildNodes()) {
      root.innerHTML = '<div style="color:#dc2626;padding:20px;font:13px/1.6 ui-monospace,monospace;white-space:pre-wrap"><strong>Runtime Error</strong>\\n\\n' + text + '<\/div>';
    }
    // Report error to parent window
    window.parent.postMessage({ type: 'preview-error', errorType: 'runtime', message: String(msg), stack: err?.stack }, '*');
  };
  window.onunhandledrejection = (e) => {
    const text = String(e.reason?.stack || e.reason).replace(/&/g, '&amp;').replace(/</g, '&lt;');
    const root = document.getElementById('root');
    if (root && !root.hasChildNodes()) {
      root.innerHTML = '<div style="color:#dc2626;padding:20px;font:13px/1.6 ui-monospace,monospace;white-space:pre-wrap"><strong>Async Error</strong>\\n\\n' + text + '<\/div>';
    }
    // Report error to parent window
    window.parent.postMessage({ type: 'preview-error', errorType: 'async', message: String(e.reason), stack: e.reason?.stack }, '*');
  };

  try {
    __req(__ENTRY, '/');
  } catch (err) {
    const msg = String(err?.stack || err).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const root = document.getElementById('root');
    if (root) {
      root.innerHTML = '<div style="color:#dc2626;padding:20px;font:13px/1.6 ui-monospace,monospace;white-space:pre-wrap"><strong style="font-size:15px">Preview Error</strong>\\n\\n' + msg + '<\/div>';
    }
    // Report error to parent window
    window.parent.postMessage({ type: 'preview-error', errorType: 'bootstrap', message: String(err), stack: err?.stack }, '*');
  }
<\/script>
</body></html>`;
}

// ─── Main component ───────────────────────────────────────────────────────────

const SandpackPreview: React.FC<SandpackPreviewProps> = ({
  files: rawFiles,
  viewportSize,
  showEditor: _showEditor = false,
  className,
  onError,
}) => {
  const [refreshKey, setRefreshKey]     = useState(0);
  const [selectedRoute, setSelectedRoute] = useState('/');
  const [urlInput, setUrlInput]         = useState('/');

  const refresh = useCallback(() => setRefreshKey((k: number) => k + 1), []);

  const files      = useMemo(() => preprocessFiles(rawFiles, selectedRoute), [rawFiles, selectedRoute]);
  const iframeDoc  = useMemo(() => buildIframeDoc(files), [files]);

  const navigateTo = useCallback((path: string) => {
    const clean = path.startsWith('/') ? path : '/' + path;
    setSelectedRoute(clean);
    setUrlInput(clean);
  }, []);

  // Listen for error messages from iframe
  React.useEffect(() => {
    if (!onError) return;

    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type === 'preview-error') {
        onError({
          message: event.data.message,
          stack: event.data.stack,
          type: event.data.errorType
        });
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [onError]);

  // Viewport width constraint for mobile/tablet previews
  const viewportStyle =
    viewportSize === 'mobile' ? { width: '375px', maxWidth: '375px', margin: '0 auto' } :
    viewportSize === 'tablet' ? { width: '768px', maxWidth: '768px', margin: '0 auto' } :
    { width: '100%' };

  return (
    <div className={cn('flex flex-col h-full overflow-hidden', className)}>
      {/* Browser chrome bar */}
      <div className="bg-gray-100 border-b border-gray-200 px-4 py-2 flex items-center gap-3 shrink-0">
        <div className="flex gap-1.5 shrink-0">
          <div className="w-2.5 h-2.5 rounded-full bg-red-400" />
          <div className="w-2.5 h-2.5 rounded-full bg-yellow-400" />
          <div className="w-2.5 h-2.5 rounded-full bg-green-400" />
        </div>
        {/* Editable address bar */}
        <div className="flex-1 flex items-center bg-white rounded-md border border-gray-200 px-3 py-1 gap-1 min-w-0">
          <span className="text-[10px] text-gray-300 font-mono shrink-0">localhost:3000</span>
          <input
            className="flex-1 text-[10px] text-gray-600 font-mono bg-transparent outline-none min-w-0"
            value={urlInput}
            onChange={e => setUrlInput(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') navigateTo(urlInput); }}
            onBlur={() => setUrlInput(selectedRoute)}
            spellCheck={false}
          />
        </div>
        <button
          onClick={refresh}
          className="p-1.5 hover:bg-gray-200 rounded transition-colors text-gray-500 hover:text-gray-700 shrink-0"
          title="Refresh preview"
        >
          <RefreshCw className="w-3.5 h-3.5" />
        </button>
      </div>
      {/* Preview iframe container — viewport width constraint */}
      <div className="flex-1 flex justify-center overflow-auto">
        <div className="flex flex-col" style={viewportStyle}>
          <iframe
            key={refreshKey}
            srcDoc={iframeDoc}
            className="border-0 bg-white"
            style={{ width: '100%', height: '100%', display: 'block' }}
            sandbox="allow-scripts allow-forms allow-popups allow-modals"
            title="Preview"
          />
        </div>
      </div>
    </div>
  );
};

// ─── Empty state ──────────────────────────────────────────────────────────────

export const SandpackEmptyState: React.FC = () => (
  <div className="flex-1 bg-background-elevated/20 p-4 md:p-8 flex items-center justify-center overflow-auto scrollbar-thin">
    <div className="flex flex-col items-center justify-center text-center p-12 space-y-6 border border-dashed border-border rounded-3xl max-w-md bg-background-card animate-in zoom-in-95">
      <div className="p-6 bg-primary/5 rounded-3xl text-primary/30">
        <MonitorPlay className="w-20 h-20" />
      </div>
      <div>
        <h3 className="text-xl font-bold mb-2 tracking-tight">Preview will appear here</h3>
        <p className="text-sm text-foreground-secondary leading-relaxed">
          Start building via chat to see your UI components come to life in real-time.
        </p>
      </div>
    </div>
  </div>
);

export default SandpackPreview;
