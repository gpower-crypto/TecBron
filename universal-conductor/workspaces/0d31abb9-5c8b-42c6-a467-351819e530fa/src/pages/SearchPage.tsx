\
import React from "react";\
import { Link } from "react-router-dom";\
import { Input } from "@/components/ui/input";\
import { Button } from "@/components/ui/button";\
import { HeaderTopBar } from "@/components/HeaderTopBar";\
import { HeaderNav } from "@/components/HeaderNav";\
import { HeaderTabs } from "@/components/HeaderTabs";\
\
const SearchPage: React.FC = () => {\
  return (\
    <div className="flex min-h-screen flex-col bg-white">\
      <HeaderTopBar />\
      <HeaderNav />\
      <HeaderTabs />\
      <main className="flex-1">\
        <section className="flex flex-col items-center gap-4 px-4 py-8 md:px-10 lg:px-20">\
          <h1 className="text-3xl font-bold text-gray-800">Search Products</h1>\
          <div className="flex w-full max-w-xl items-center space-x-2">\
            <Input type="text" placeholder="Search..." className="flex-grow" />\
            <Button type="submit">Search</Button>\
          </div>\
        </section>\
\
        <section className="border-t border-gray-200 px-4 py-8 md:px-10 lg:px-20">\
          <h2 className="mb-4 text-2xl font-semibold text-gray-800">Popular Categories</h2>\
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-4">\
            <div className="group relative cursor-pointer">\
              <img\
                src="/placeholder-image-1.jpg" // Replace with actual image path\
                alt="Women’s Sweaters"\
                className="h-64 w-full object-cover transition-transform duration-300 group-hover:scale-105"\
              />\
              <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-30 opacity-0 transition-opacity duration-300 group-hover:opacity-100">\
                <p className="text-xl font-bold text-white">Women’s Sweaters</p>\
              </div>\
            </div>\
            <div className="group relative cursor-pointer">\
              <img\
                src="/placeholder-image-2.jpg" // Replace with actual image path\
                alt="Women’s Bottom"\
                className="h-64 w-full object-cover transition-transform duration-300 group-hover:scale-105"\
              />\
              <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-30 opacity-0 transition-opacity duration-300 group-hover:opacity-100">\
                <p className="text-xl font-bold text-white">Women’s Bottom</p>\
              </div>\
            </div>\
            <div className="group relative cursor-pointer">\
              <img\
                src="/placeholder-image-3.jpg" // Replace with actual image path\
                alt="Women’s Boots"\
                className="h-64 w-full object-cover transition-transform duration-300 group-hover:scale-105"\
              />\
              <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-30 opacity-0 transition-opacity duration-300 group-hover:opacity-100">\
                <p className="text-xl font-bold text-white">Women’s Boots</p>\
              </div>\
            </div>\
            <div className="group relative cursor-pointer">\
              <img\
                src="/placeholder-image-4.jpg" // Replace with actual image path\
                alt="Men’s Best Sellers"\
                className="h-64 w-full object-cover transition-transform duration-300 group-hover:scale-105"\
              />\
              <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-30 opacity-0 transition-opacity duration-300 group-hover:opacity-100">\
                <p className="text-xl font-bold text-white">Men’s Best Sellers</p>\
              </div>\
            </div>\
          </div>\
        </section>\
      </main>\
    </div>\
  );\
};\
\
export default SearchPage;\
