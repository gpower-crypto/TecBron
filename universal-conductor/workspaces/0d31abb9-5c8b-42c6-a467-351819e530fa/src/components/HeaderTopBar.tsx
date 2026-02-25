import React from "react";
import { Link } from "react-router-dom";

const HeaderTopBar: React.FC = () => {
  return (
    <div className="bg-black flex items-center justify-center gap-2 px-7 py-1.5">
      <p className="text-white text-xs font-demi">Get early access on launches and offers.</p>
      <Link to="#" className="text-white text-xs underline">
        Sign Up For Texts
      </Link>
      <svg
        width="14"
        height="14"
        viewBox="0 0 14 14"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M7.41667 3.06665L11.1 7.06665"
          stroke="white"
          stroke-width="1"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
        <path
          d="M2.19995 7.06665H11.1"
          stroke="white"
          stroke-width="1"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
        <path
          d="M7.875 3.06665L4.05827 7.06665"
          stroke="white"
          stroke-width="1"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    </div>
  );
};

export default HeaderTopBar;
