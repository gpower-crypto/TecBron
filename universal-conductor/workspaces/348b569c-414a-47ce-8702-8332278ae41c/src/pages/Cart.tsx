import React, { useState } from 'react';
import { X, Star, Truck, RefreshCw, Gift, ChevronLeft, ChevronRight } from 'lucide-react';
import Header from '@/components/layouts/Header';
import CartItem from '@/components/CartItem';
import CartSummary from '@/components/CartSummary';
import EmptyCartState from '@/components/EmptyCartState';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

const Cart: React.FC = () => {
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [cartItems, setCartItems] = useState([
    {
      id: '1',
      image: 'https://s3-alpha-sig.figma.com/img/1970/2a49/5fdb608ef748a12199b7b5f47b9be94c?Expires=1773014400&Key-Pair-Id=APKAQ4GOSFWCW27IBOMQ&Signature=V7mAxA3J3vkF1AhPPF-q47kMLR28fX6FWXH1tvTB-6T9QOHAq9vCzkGs4ypgVbWwnHeZrWTqhBXAl8knotXF-t01l5JVSYGJ21SXJMd54fofWve77cRtqZnd4Ro2YaInSQTNtjQAb2khu3DRpHImay7W61xISEZCcovKW594ZE~KHC8RWCg~q1f9HsJ6ZqAf-GrUz6Y~hE3m8ySCETNI-CgEk56b-B8RZu4kJlpO-TApa7RxCizzrXvQEckw~FSqd1Z9w-oJN9OqugiQ12qSw~5lGpsRb1bDXpghGMHQhZH3xVmtPBwpq6uKlKvh22zusAlIT0uB~Bkv1KRZ~F9kug__',
      title: 'The Organic Cotton Long-Sleeve Turtleneck',
      variant: 'Medium | Black',
      price: 35,
      originalPrice: 50,
      discount: '30% Off',
      quantity: 1,
    },
    {
      id: '2',
      image: 'https://s3-alpha-sig.figma.com/img/fd14/af64/359548dfb6854a385fa50ddb016ebb2c?Expires=1773014400&Key-Pair-Id=APKAQ4GOSFWCW27IBOMQ&Signature=p6dAoJoNftxvLBgiUrm-LNItGXI-Sgi4yid0QF0-1yHboZt5ZUszwPjA5f2cQsARfEsleXBET~WN6ajzK~0zv3BvArdVawrN8CkqWl68RyzfpM6Q9Bh5KsG0ysJlj1K6eNvLwLkWQAn8K0HeWlQcRDNoShM-bdwwkKaIxU7~681ar4Hs95l32HO7-m~UrDGdPzm-IO6KYwk7vwmYigclQ~c86MEuRBG3DHNfKDHq1MTgtLk7OZH~OVnbDUL3ppYtoJHYdCU6tVwHWUM73KLdqScY71aQ-8LWs9Hl5jaCJzjwIRdKShrMDPMiIYqhhgtIAZl0GhKaByd62Hw~vpdxxA__',
      title: 'The ReWool® Oversized Shirt Jacket',
      variant: 'Small | Black',
      price: 167,
      originalPrice: 238,
      discount: '30% Off',
      quantity: 1,
    }
  ]);

  const updateQuantity = (id: string, newQuantity: number) => {
    setCartItems(prev => prev.map(item => item.id === id ? { ...item, quantity: newQuantity } : item));
  };

  const removeItem = (id: string) => {
    setCartItems(prev => prev.filter(item => item.id !== id));
  };

  const subtotal = cartItems.reduce((acc, item) => acc + (item.price * item.quantity), 0);
  const itemCount = cartItems.reduce((acc, item) => acc + item.quantity, 0);

  return (
    <div className="relative min-h-screen bg-white font-['Maison_Neue',sans-serif]">
      <Header />

      {/* Product Detail Page Content (Background) */}
      <main className="max-w-[1400px] mx-auto px-[20px] lg:px-[80px] py-[30px] flex flex-col lg:flex-row gap-[24px]">
        {/* Left: Image Gallery */}
        <div className="flex-grow flex flex-col gap-[8px]">
          <div className="flex flex-col md:flex-row gap-[8px]">
            <div className="relative flex-grow h-[508px] overflow-hidden group">
              <img 
                src="https://s3-alpha-sig.figma.com/img/eaf0/1c02/60229e5edf963ce67e83b7f3f91f57d8?Expires=1773014400&Key-Pair-Id=APKAQ4GOSFWCW27IBOMQ&Signature=QVIBMIdnm0vyL1TXAPXN6ZmMa0feIL~TPIJaIhR5TKTL6LjFbEdjPQW7Jd~5qoacpPEN8Jb7AXwVJ31GP018h5UAahnHRpd-pTwZ4Hlp50vzLYJ0giDBwFG3jHM2vX85jw7YMT~awgf-LiW8ShBLSJ~xuBhJCwyOv~Wl4RyN7cEhsYbK-xhXJ1kEUTZwZ84yD1C7VvlaY0qO9NVLVBMnMw96JWzbq44dodUKBWi8qwEzEUyLch6bThieW-aURt9qfszntgWPLWylD8vwqVxuRMXJdUS-u9wpglyFDM~Pb-dp37komW7PW5fu4XkkRerauVm7-KOB0IBoZB5Iw8GLTw__" 
                alt="Product main" 
                className="w-full h-full object-cover transition-transform duration-700 ease-in-out group-hover:scale-110"
              />
              <div className="absolute top-[8px] left-[8px]">
                <Badge className="bg-white hover:bg-white text-[#D0021B] border-none rounded-none px-[6px] py-[4px] text-[12px]">30% off</Badge>
              </div>
            </div>
            <div className="flex-grow h-[508px] overflow-hidden group">
              <img 
                src="https://s3-alpha-sig.figma.com/img/ba8f/55f9/10bbf0dc89e02b6aaea78eb6f954f37a?Expires=1773014400&Key-Pair-Id=APKAQ4GOSFWCW27IBOMQ&Signature=Y5pCvQMcZFkER857waR638ieg9E78tKiMT0OkIh5RVE86eyxPd4D7vIn3R4bMfUb9hl15X7N411d6nRB9PAiC1Glss-NM0BWCRQuu-WoTTgAii0biYC0EWQ0rEElpRp6qXsFsppf3LpEFOWgbAy23EF151l8ZX8tNhziHwC80vaMSBWKEbNwEPcTse~ENbIEgqqAemF3oJL8To5MUR18Ko7wwXm0U-cl3iLEdKWTqbjxJgetpYtsl5h-xjYF~AtcT4wZuYt5e-auJIVx~4DYaZ3YbgzmtW8bVf9JK6SLMjE03fh0k7uz0RvpZqrmoaFA6I-74cdaQfVOXHyo3JtIIg__" 
                alt="Product detail 1" 
                className="w-full h-full object-cover transition-transform duration-700 ease-in-out group-hover:scale-110"
              />
            </div>
          </div>
          <div className="flex flex-col md:flex-row gap-[8px]">
            <div className="flex-grow h-[508px] overflow-hidden group">
              <img 
                src="https://s3-alpha-sig.figma.com/img/2b26/d64d/96fa2da25c4c1dd97a376a8129701444?Expires=1773014400&Key-Pair-Id=APKAQ4GOSFWCW27IBOMQ&Signature=r~Th6XZpnmzFfQoO7JJfDAX5tZmDD76Emjm8qBprcN4Epr1fAIFcXP3kFOr0HI84ZOnFHDrRsWkgc1kXZwcXQrGsT0hFIKPD6CUnIOkYhtbuaQ7INOMnRasfNDOMq1n8JqzKa6NPVTsNztdKTJyA5ooduloYXZaAlkpRO1vwxuFye-v7-wu7~UxbQFtT1rMqQNErJrTcfi0GOcFxVX-T4tUYw53zzs3RhHlUcHVR~QG2IAJoFiMBFNIGQqbPIyGLiYF-8lEkkeQ6WtWob~jdqvjfucUmG5qLyGOjyJrm77N-CvOJlXJV5xB9w0cbnlS~yE7L3gyf20MwK1UTk413Kw__" 
                alt="Product detail 2" 
                className="w-full h-full object-cover transition-transform duration-700 ease-in-out group-hover:scale-110"
              />
            </div>
            <div className="flex-grow h-[508px] overflow-hidden group">
              <img 
                src="https://s3-alpha-sig.figma.com/img/c45a/7d3d/bd241e634807416d071d6501b20a5872?Expires=1773014400&Key-Pair-Id=APKAQ4GOSFWCW27IBOMQ&Signature=DZFf4HbZOzzMlA9~XC3r8IdYKTdEwfkjpIwmn5TyduiptyT42vp8YSTxxmhoA-EujaDGMoRlaKRS~Ayq9hy4ZcWu4bfTGXCHqFy4K-lsrl2l7RI1hIvS-r9VNxbJyaggCCezkJfJ-jx5c5topacW69EoiN0OjIVwDqUXjFvyCLQTSbebSsggjvlWH~2jEfD1ezlUtaoY9pftY4WpViuD2Jhe4ozLp8h~9FGopRuhlQBPAIHb0F~UetbK73TQYlR6-COEbms4ioxbTPDHCaT3GdOHX7jamFLH0Og~g~cTdTzRL51Mt4JINKzZZjtgXZ5ROLYAxn9rBVoZhrxZI1dmCw__" 
                alt="Product detail 3" 
                className="w-full h-full object-cover transition-transform duration-700 ease-in-out group-hover:scale-110"
              />
            </div>
          </div>
        </div>

        {/* Right: Product Info */}
        <div className="w-full lg:w-[384px] flex flex-col">
          <div className="border-b border-[#DDDBDC] pb-[16px] mb-[18px]">
            <p className="text-[12px] text-[#737373] mb-[4px]">Men / Outerwear - Jackets & Coats</p>
            <div className="flex justify-between items-start gap-[10px]">
              <h1 className="text-[24px] text-[#000000] font-normal leading-[1.38]">The ReWool® Oversized Shirt Jacket</h1>
              <div className="flex items-center gap-[4px] pt-[4px]">
                <span className="text-[24px] text-[#737373] line-through">$238</span>
                <span className="text-[24px] text-[#000000]">$167</span>
              </div>
            </div>
            <div className="flex items-center gap-[10px] mt-[4px]">
              <div className="flex items-center gap-[4px]">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} size={12} fill="#262626" stroke="#262626" />
                ))}
              </div>
              <span className="text-[12px] text-[#737373]">5.0 (2 Reviews)</span>
            </div>
          </div>

          {/* Color Selection */}
          <div className="py-[18px]">
            <div className="flex gap-[12px] mb-[12px]">
              <span className="text-[12px] font-semibold text-[#000000]">Color</span>
              <span className="text-[12px] text-[#000000]">Black / Olive</span>
            </div>
            <div className="flex gap-[12px]">
              <div className="w-[32px] h-[32px] rounded-full border border-[#000000] p-[2px]">
                <div className="w-full h-full rounded-full bg-[#113081]"></div>
              </div>
              <div className="w-[32px] h-[32px] rounded-full p-[2px]">
                <div className="w-full h-full rounded-full bg-[#7D3D0E]"></div>
              </div>
            </div>
          </div>

          {/* Size Selection */}
          <div className="py-[18px]">
            <div className="flex justify-between items-center mb-[12px]">
              <span className="text-[12px] font-semibold text-[#000000]">Size</span>
              <button className="text-[12px] underline text-[#737373]">Size Guide</button>
            </div>
            <div className="flex flex-wrap gap-[12px]">
              {['XS', 'S', 'M', 'L', 'XL', 'XXL'].map(size => (
                <button 
                  key={size}
                  className={`w-[45px] h-[40px] flex items-center justify-center text-[12px] border ${size === 'M' ? 'border-[#000000] bg-white' : 'border-transparent bg-[#F5F4F4]'} text-[#737373] hover:border-[#000000] transition-colors`}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>

          {/* Add to Bag */}
          <div className="py-[32px]">
            <Button 
              className="w-full bg-[#262626] hover:bg-[#000000] text-white py-[24px] rounded-none text-[14px] uppercase tracking-[0.1em]"
              onClick={() => setIsCartOpen(true)}
            >
              Add To Bag
            </Button>
          </div>

          {/* Info Sections */}
          <div className="border-t border-[#DDDBDC] py-[24px] flex flex-col gap-[24px]">
            <div className="flex items-center gap-[16px]">
              <div className="w-[34px] h-[34px] flex items-center justify-center border border-[#DDDBDC]">
                <Truck size={18} className="text-[#262626]" />
              </div>
              <div className="flex flex-col">
                <span className="text-[14px] font-semibold text-[#000000]">Free Shipping</span>
                <span className="text-[12px] text-[#000000]">On all U.S. orders over $100 Learn more.</span>
              </div>
            </div>
            <div className="flex items-center gap-[16px]">
              <div className="w-[34px] h-[34px] flex items-center justify-center border border-[#DDDBDC]">
                <RefreshCw size={18} className="text-[#262626]" />
              </div>
              <div className="flex flex-col">
                <span className="text-[14px] font-semibold text-[#000000]">Easy Returns</span>
                <span className="text-[12px] text-[#000000]">Extended returns through January 31. Returns Details.</span>
              </div>
            </div>
            <div className="flex items-center gap-[16px]">
              <div className="w-[34px] h-[34px] flex items-center justify-center border border-[#DDDBDC]">
                <Gift size={18} className="text-[#262626]" />
              </div>
              <div className="flex flex-col">
                <span className="text-[14px] font-semibold text-[#000000]">Send It As A Gift</span>
                <span className="text-[12px] text-[#000000]">Add a free personalized note during checkout.</span>
              </div>
            </div>
          </div>

          <div className="border-t border-[#DDDBDC] pt-[40px] pb-[12px] flex flex-col gap-[16px]">
            <h3 className="text-[16px] font-semibold text-[#000000] text-left">Part shirt, part jacket, all style.</h3>
            <p className="text-[14px] leading-[1.5] text-[#000000]">
              Meet your new chilly weather staple. The ReWool® Oversized Shirt Jacket has all the classic shirt detailing—collar, cuffs with buttons, and a shirttail hem, along with two front chest flap pockets and on-seam pockets. The sleeves are fully lined for added warmth and it’s made with a GRS-certified recycled Italian Wool and GRS-certified recycled nylon blend. Think cozy, comfy, and oh-so easy to layer.
            </p>
          </div>

          <div className="border-t border-[#DDDBDC] py-[20px] flex justify-between items-center">
            <span className="text-[16px] font-semibold text-[#000000]">Model</span>
            <span className="text-[14px] text-[#000000]">Model is 6′2″, wearing a size M</span>
          </div>
          
          <div className="border-t border-[#DDDBDC] py-[20px] flex justify-between items-start">
            <span className="text-[16px] font-semibold text-[#000000]">Fit</span>
            <div className="text-right flex flex-col">
              <span className="text-[14px] text-[#000000]">Questions about fit?</span>
              <span className="text-[14px] text-[#000000] underline">Contact Us</span>
              <span className="text-[14px] text-[#000000] underline">Size Guide</span>
            </div>
          </div>

          <div className="border-t border-b border-[#DDDBDC] py-[20px] flex flex-col gap-[12px]">
            <span className="text-[16px] font-semibold text-[#000000]">Sustainability</span>
            <img 
              src="https://s3-alpha-sig.figma.com/img/0a13/fe64/3c433c722b1a0919c1ec3987285b05b7?Expires=1773014400&Key-Pair-Id=APKAQ4GOSFWCW27IBOMQ&Signature=Z6h-w8ixsre9McPb9PI9GhlAw9rRMGHiboG3kdEHKNxbdPcrQRHnTi7GwFjtvdia4rnCv~-tQ-Z-KfmKtwornRbxPuuFqUHt3aPjR2HnoAFa6urkiQefgm7TAv3QKd~a0qw6EhgDDMkiLqjlGiIIyGbTm5YpZAIgj98rOoVk84BLyf-OzwLIGIJLhAt9s6hE2n30PP7G7tIFJ6qn38GAX~6Js1vNQGujmz7uwxJ0d7xxSYw5VFhCByI3eojZwU120sc7J2Rdr-90RKjbmDCjKBFjmU24gdOr7wXmVxs~8nSxFZfn9LbFgyw1CXzJ~QIzls-UGSsy6nHt~aCL8tanqw__" 
              alt="Sustainability logos" 
              className="h-[63px] object-contain object-left"
            />
          </div>
        </div>
      </main>

      {/* Cart Overlay & Sidebar */}
      {isCartOpen && (
        <>
          {/* Overlay Background */}
          <div 
            className="fixed inset-0 bg-black/60 z-[140] transition-opacity"
            onClick={() => setIsCartOpen(false)}
          />
          
          {/* Cart Sidebar */}
          <div className="fixed right-0 top-0 bottom-0 w-full md:w-[477px] bg-white z-[150] flex flex-col shadow-xl animate-in slide-in-from-right duration-300">
            {/* Header */}
            <div className="p-[20px] flex flex-col gap-[24px]">
              <div className="flex justify-end">
                <button 
                  onClick={() => setIsCartOpen(false)}
                  className="p-2 text-[#262626] hover:opacity-70 transition-opacity"
                >
                  <X size={24} strokeWidth={1.5} />
                </button>
              </div>
              <h2 className="text-[24px] font-semibold text-[#000000]">Your Cart</h2>
            </div>

            {/* Scrollable Content */}
            <div className="flex-grow overflow-y-auto px-[20px] pb-[40px]">
              {cartItems.length > 0 ? (
                <div className="flex flex-col gap-[16px]">
                  {cartItems.map(item => (
                    <CartItem 
                      key={item.id}
                      {...item}
                      onUpdateQuantity={updateQuantity}
                      onRemove={removeItem}
                    />
                  ))}

                  {/* Before You Go Section */}
                  <div className="mt-[24px] flex flex-col gap-[16px]">
                    <h3 className="text-[14px] font-semibold text-[#000000]">Before You Go</h3>
                    <div className="border border-[#DDDBDC] p-[10px] flex gap-[16px]">
                      <div className="w-[70px] h-[100px] flex-shrink-0">
                        <img 
                          src="https://s3-alpha-sig.figma.com/img/1d45/8e50/172120fdeaa25e45e3250584f14cc663?Expires=1773014400&Key-Pair-Id=APKAQ4GOSFWCW27IBOMQ&Signature=IxaXnxYjp7Ykvk3tNSbrtA6zgmTWMJvacBtpf8KrlfEQ0ALrtm87ZAyeFvzGl8Pc8G5JA9rZg5Ux6bMWgRgmzJQIu5ZKVJD8YeYlUQERLqLKEs-9s~2seP2ozfxnhoWY01u3oosbuNrwseWa46MdBbfXUoKpCgkmmnE-MPQTQ2Q14In6T~hgAg1ZihDIr7gbvzlsY3~fCDBm3Ic55tJXLlXYoR77twD4YyZ9fP7vJcumq-W0a1VDncJLR4vpRZojhkDLanStIaIIwzLYAraqFsbbx191-hCbwoKNKfuugnFKTna5wBdkrzoHCIR2CQOF8SUSvzrv-Esge3gs7mML6g__" 
                          alt="Upsell item" 
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex flex-col justify-between flex-grow">
                        <div>
                          <h4 className="text-[14px] text-[#000000] font-normal">The Good Merino Wool Beanie</h4>
                          <p className="text-[12px] text-[#737373]">One Size | Chambray Blue</p>
                        </div>
                        <div className="flex justify-between items-end">
                          <span className="text-[12px] font-semibold text-[#262626]">$35</span>
                          <Button className="bg-[#262626] hover:bg-[#000000] text-white text-[14px] px-[16px] py-[8px] h-auto rounded-none uppercase tracking-wider">
                            Add
                          </Button>
                        </div>
                      </div>
                    </div>
                    {/* Carousel Indicators */}
                    <div className="flex justify-center gap-[12px]">
                      <div className="w-[7px] h-[7px] rounded-full bg-[#262626]"></div>
                      <div className="w-[7px] h-[7px] rounded-full bg-[#DDDBDC]"></div>
                      <div className="w-[7px] h-[7px] rounded-full bg-[#DDDBDC]"></div>
                      <div className="w-[7px] h-[7px] rounded-full bg-[#DDDBDC]"></div>
                    </div>
                  </div>
                </div>
              ) : (
                <EmptyCartState />
              )}
            </div>

            {/* Footer / Summary */}
            {cartItems.length > 0 && (
              <CartSummary 
                subtotal={subtotal} 
                itemCount={itemCount} 
                onCheckout={() => console.log('Checkout')} 
              />
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default Cart;
