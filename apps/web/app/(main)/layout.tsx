import MobileBottomNav from "@widgets/layout/MobileBottomNav";
import Footer from "@shared/ui/Footer";

export default function MainLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      <div className="min-h-screen bg-[#FDFDFD] text-gray-900">{children}</div>
      <div className="hidden lg:block">
        <Footer />
      </div>
      <MobileBottomNav />
    </>
  );
}
