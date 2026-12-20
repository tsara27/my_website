import Link from "next/link";
import cn from "classnames";
import { useNavLinks } from "../../../lib/useNavLinks";

function Navbar() {
  const links = useNavLinks();

  return (
    <header className="sm:container mx-auto py-7">
      <nav aria-label="Main" className="flex xs:flex-col sm:flex-row justify-between gap-y-4 px-7">
        <div className="nav-logo">
          <Link href="/" className="font-logo text-3xl text-faded-red">
            Tsara Fatma
          </Link>
        </div>
        <div className="nav-links flex gap-x-5 font-display text-xl tracking-0">
          {links.map(({ href, label, isActive, ariaCurrent }) => (
            <Link
              key={href}
              href={href}
              aria-current={ariaCurrent}
              className={cn(isActive ? "text-black" : "text-gray")}
            >
              {label}
            </Link>
          ))}
        </div>
      </nav>
    </header>
  );
}

export default Navbar;
