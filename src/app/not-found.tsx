export default function NotFound() {
  return (
    <main className="grove min-h-dvh">
      <img src="/art/grove.webp" alt="" width={2000} height={900} />
      <div className="page relative text-center">
        <h1 className="display text-[clamp(2.8rem,8vw,4.8rem)]">لا شيء مزروع هنا</h1>
        <p className="mx-auto mt-3 max-w-[28rem] text-lg leading-relaxed">ربما كُتب الرابط ناقصًا، أو تغيّر مكان الصفحة.</p>
        <a href="/" className="btn btn-main mt-6">عد إلى المزرعة</a>
      </div>
    </main>
  );
}
