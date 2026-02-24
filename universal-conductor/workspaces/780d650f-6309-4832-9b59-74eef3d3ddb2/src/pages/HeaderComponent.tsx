import Header from "@/components/Header";

const HeaderComponentPage = () => {
  return (
    <div className="min-h-screen bg-white">
      <Header />
      <main className="flex flex-col items-center justify-center py-20">
        <h1 className="text-4xl font-bold text-[#262626]">Header Component Preview</h1>
        <p className="text-lg text-[#737373] mt-4">Scroll to see sticky behavior</p>
        <div className="h-[200vh]" />
      </main>
    </div>
  );
};

export default HeaderComponentPage;
