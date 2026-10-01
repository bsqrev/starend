// The prospect page is always the Brand theme: visitors have no theme switch, and an
// admin's saved portal theme (set by the root layout's script) must not reach it.
const forceBrand = `var d=document.documentElement;d.setAttribute("data-theme","brand");d.classList.add("dark");d.style.colorScheme="dark"`;

export default function WebLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: forceBrand }} />
      {children}
    </>
  );
}
