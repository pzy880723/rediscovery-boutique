const Footer = () => {
  return (
    <footer className="bg-foreground text-background/70 py-16 px-6">
      <div className="max-w-5xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10 mb-12">
          {/* Brand */}
          <div>
            <h4 className="font-display text-lg font-bold text-background mb-3">BOOMER OFF</h4>
            <p className="text-sm leading-relaxed">
              宝暮（上海）品牌管理有限公司
            </p>
          </div>

          {/* Contact */}
          <div>
            <h4 className="text-sm font-bold text-background mb-3">联系我们</h4>
            <p className="text-sm mb-1">邮箱：87113811@qq.com</p>
            <p className="text-sm">电话：18657433310</p>
          </div>

          {/* Social */}
          <div>
            <h4 className="text-sm font-bold text-background mb-3">关注我们</h4>
            <div className="flex gap-4 text-sm">
              <span className="hover:text-background transition-colors cursor-pointer">微信公众号</span>
              <span className="hover:text-background transition-colors cursor-pointer">小红书</span>
              <span className="hover:text-background transition-colors cursor-pointer">抖音</span>
            </div>
          </div>
        </div>

        <nav className="mb-6 flex flex-wrap gap-x-5 gap-y-3 text-sm" aria-label="逛店指南">
          <a href="/zh/categories/">中文逛店指南</a>
          <a href="/en/" lang="en">English</a>
          <a href="/ja/" lang="ja">日本語</a>
          <a href="/ko/" lang="ko">한국어</a>
          <a href="/ru/" lang="ru">Русский</a>
          <a href="/zh-hant/" lang="zh-Hant">繁體中文</a>
        </nav>
        <div className="border-t border-background/10 pt-6 flex flex-col md:flex-row justify-between items-center gap-4 text-xs">
          <div className="flex gap-4">
            <span className="hover:text-background transition-colors cursor-pointer">隐私政策</span>
            <span className="hover:text-background transition-colors cursor-pointer">用户协议</span>
          </div>
          <p className="flex items-center gap-3">
            <span>沪ICP备2026013612号 © {new Date().getFullYear()} BOOMER OFF. All rights reserved.</span>
            <a
              href="/admin/login"
              className="text-background/30 hover:text-background/70 transition-colors"
              aria-label="后台入口"
            >
              ·
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
