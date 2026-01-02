import React from 'react';
import type { FigmaNode } from '../types';
import { Layout, Frame, Component, Layers, ChevronRight, ChevronDown } from 'lucide-react';

interface ContextDrawerProps {
    nodes: FigmaNode[];
    visible: boolean;
}

const TreeNode: React.FC<{ node: FigmaNode; depth: number }> = ({ node, depth }) => {
    const [isOpen, setIsOpen] = React.useState(true);

    const getIcon = (type: FigmaNode['type']) => {
        switch (type) {
            case 'FRAME': return <Frame size={14} className="text-indigo-400" />;
            case 'COMPONENT': return <Component size={14} className="text-emerald-400" />;
            case 'INSTANCE': return <Layout size={14} className="text-purple-400" />;
            default: return <Layers size={14} className="text-slate-400" />;
        }
    };

    return (
        <div className="select-none">
            <div
                className="flex items-center gap-2 py-1.5 px-2 hover:bg-white/5 rounded cursor-pointer transition-colors"
                style={{ paddingLeft: `${depth * 16 + 8}px` }}
                onClick={() => setIsOpen(!isOpen)}
            >
                <span className="text-slate-500">
                    {node.children ? (
                        isOpen ? <ChevronDown size={12} /> : <ChevronRight size={12} />
                    ) : <div className="w-3 h-3" />}
                </span>
                {getIcon(node.type)}
                <span className={`text-xs font-mono truncate ${node.status === 'analyzed' ? 'text-white' : 'text-slate-500'}`}>
                    {node.name}
                </span>
            </div>
            {isOpen && node.children && (
                <div>
                    {node.children.map(child => (
                        <TreeNode key={child.id} node={child} depth={depth + 1} />
                    ))}
                </div>
            )}
        </div>
    );
};

export const ContextDrawer: React.FC<ContextDrawerProps> = ({ nodes, visible }) => {
    return (
        <div
            className={`fixed right-0 top-0 bottom-0 w-72 bg-[#0B0E14]/90 backdrop-blur-xl border-l border-white/10 transform transition-transform duration-500 ease-out z-20 flex flex-col ${visible ? 'translate-x-0' : 'translate-x-full'}`}
        >
            <div className="h-16 flex items-center px-6 border-b border-white/10">
                <h3 className="text-sm font-semibold tracking-wider text-slate-400 uppercase">Figma Skeleton</h3>
            </div>
            <div className="flex-1 overflow-y-auto py-4 custom-scrollbar">
                {nodes.map(node => (
                    <TreeNode key={node.id} node={node} depth={0} />
                ))}
            </div>
            <div className="p-4 border-t border-white/10 bg-white/5">
                <div className="flex items-center gap-2 text-xs text-indigo-400">
                    <div className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
                    Live Connection Active
                </div>
            </div>
        </div>
    );
};
