import { Link } from "react-router-dom";

interface NavMenuLinksProps {
  title: string;
  links: string[];
}

const NavMenuLinks = ({ title, links }: NavMenuLinksProps) => {
  return (
    <div className="flex flex-col gap-4 flex-1">
      <h4 className="text-[#737373] text-[10px] font-semibold leading-[1.6em] tracking-[0.06em] uppercase">
        {title}
      </h4>
      <ul className="flex flex-col gap-4">
        {links.map((link) => (
          <li key={link}>
            <Link
              to="#"
              className="text-[#262626] text-sm font-normal leading-[1.199em] tracking-[0.099em] hover:underline"
            >
              {link}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default NavMenuLinks;
