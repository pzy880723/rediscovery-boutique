import { motion } from "framer-motion";
import { ChevronDown } from "lucide-react";
import heroBg from "@/assets/hero-bg.jpg";

const HeroSection = () => {
  return (
    <section
      className="relative min-h-screen flex flex-col items-center justify-center px-6 py-28"
      style={{ backgroundImage: `url(${heroBg})`, backgroundSize: "cover", backgroundPosition: "center" }}
    >
      <div className="absolute inset-0 bg-black/60" />

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="relative z-10 text-center max-w-2xl"
      >
        <h1 className="font-display text-white font-bold">
          <span className="block text-4xl md:text-6xl tracking-tight">BOOMER OFF</span>
          <span className="block mt-2 text-2xl md:text-4xl tracking-wide">上海与温州中古杂货店</span>
        </h1>
        <p className="mt-5 text-white tracking-widest">虽古但新，信任可见。</p>
        <p lang="en" className="mt-1 text-sm text-white/80 italic tracking-wide">
          Reunite with Time, Discover Everyday Surprises.
        </p>
        <p className="mt-6 text-sm md:text-base text-white/95 leading-relaxed max-w-lg mx-auto">
          在上海南京西路、新天地和徐家汇淘日本与欧洲瓷器、老玩具、首饰和 CCD 相机，或去温州朔门老街挑一件伴手礼。
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3 text-sm font-semibold">
          <a href="/zh/categories/" className="rounded-full bg-white text-black px-6 py-3 hover:bg-white/90">按品类找店</a>
          <a href="#stores" className="rounded-full px-6 py-3 text-white border border-white/80 hover:bg-white/15">查看门店路线</a>
        </div>
        <nav className="mt-5 flex flex-wrap justify-center gap-x-4 gap-y-2 text-sm text-white underline underline-offset-4" aria-label="多语言逛店指南">
          <a href="/en/" lang="en">English</a>
          <a href="/ja/" lang="ja">日本語</a>
          <a href="/ko/" lang="ko">한국어</a>
          <a href="/ru/" lang="ru">Русский</a>
          <a href="/zh-hant/" lang="zh-Hant">繁體中文</a>
        </nav>
      </motion.div>

      <motion.a
        href="#about"
        aria-label="了解 BOOMER OFF"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.2, duration: 0.6 }}
        className="absolute bottom-10 z-10 text-white/60 hover:text-white transition-colors"
      >
        <ChevronDown size={32} className="animate-bounce" />
      </motion.a>
    </section>
  );
};

export default HeroSection;
