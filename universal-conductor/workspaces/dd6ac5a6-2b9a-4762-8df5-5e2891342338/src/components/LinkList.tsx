import { cn } from "@/lib/utils";

interface LinkListProps {
  title: string;
  links: string[];
  className?: string;
}

const LinkList = ({ title, links, className }: LinkListProps) => {
  return (
    <div className={cn("flex flex-col gap-[16px] flex-1", className)}>
      <h4 className="text-[#737373] font-['Maison_Neue'] font-semibold text-[10px] leading-[1.6em] tracking-[0.06em] uppercase">
        {title}
      </h4>
      <ul className="flex flex-col gap-[16px]">
        {links.map((link) => (
          <li key={link}>
            <a 
              href="#" 
              className="text-[#262626] font-['Maison_Neue'] font-normal text-[14px] leading-[1.2em] hover:underline"
            >
              {link}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default LinkList;
