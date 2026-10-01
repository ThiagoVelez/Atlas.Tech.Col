import React, { useState, useEffect } from "react";

const Navbar: React.FC<{ hideOnMobile?: boolean }> = ({ hideOnMobile = false }) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState("home");

  const navLinks = [
    { name: "Inicio", href: "#home", id: "home" },
    { name: "Servicios", href: "#servicios", id: "servicios" },
    { name: "Proyectos", href: "#proyectos", id: "proyectos" },
    { name: "Nosotros", href: "#nosotros", id: "nosotros" },
  ];

  useEffect(() => {
    const handleScroll = () => {
      const sections = navLinks.map((link) => document.getElementById(link.id));
      const scrollPosition = window.scrollY + 100;

      sections.forEach((section) => {
        if (section) {
          const sectionTop = section.offsetTop;
          const sectionHeight = section.offsetHeight;
          if (
            scrollPosition >= sectionTop &&
            scrollPosition < sectionTop + sectionHeight
          ) {
            setActiveSection(section.id);
          }
        }
      });
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <nav className={`absolute top-0 w-full z-50 bg-white/90 backdrop-blur-md ${hideOnMobile ? 'hidden md:block' : ''}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-20">
          {/* Hanging Logo Banner (Independent & Transparent) */}
          <div className="absolute top-0 left-3 sm:left-4 lg:left-8 w-16 h-16 sm:w-28 sm:h-36 md:w-36 md:h-44 flex items-center justify-center overflow-visible z-[60] transition-all duration-500 hover:translate-y-1">
            <a href="#home" className="flex items-center justify-center w-full h-full group">
              <img
                src="/LogoAC.png?v=1"
                alt="Atlas Tech Col Logo"
                className="w-full h-full object-contain sm:scale-[1.5] md:scale-[1.8] drop-shadow-md transition-transform duration-500 sm:group-hover:scale-[2]"
              />
            </a>
          </div>

          {/* Spacer to respect logo position */}
          <div className="w-16 sm:w-28 md:w-36 flex-shrink-0"></div>

          {/* Desktop Nav */}
          <div className="hidden md:flex flex-1 justify-end space-x-2 items-center">
            {navLinks.map((link) => (
              <a
                key={link.name}
                href={link.href}
                className={`relative px-4 py-2 rounded-xl transition-all duration-300 font-medium text-sm lg:text-base group overflow-hidden ${
                  activeSection === link.id
                    ? "text-primary bg-primary/10"
                    : "text-gray-600 hover:text-primary hover:bg-gray-50"
                }`}
              >
                <span className="relative z-10">{link.name}</span>
                <span className={`absolute bottom-0 left-1/2 -translate-x-1/2 h-0.5 rounded-full bg-primary transition-all duration-300 ${
                  activeSection === link.id ? "w-1/2" : "w-0 group-hover:w-1/2"
                }`}></span>
              </a>
            ))}

            <div className="pl-4">
              <a
                href="https://www.instagram.com/atlas.tech.col/"
                target="_blank"
                rel="noopener noreferrer"
                className="relative inline-flex items-center justify-center bg-primary text-black px-8 py-2.5 rounded-full font-bold shadow-lg hover:shadow-primary/50 hover:-translate-y-1 transition-all duration-300 text-sm group overflow-hidden"
              >
                <span className="relative z-10 flex items-center gap-2">
                  Contactar
                </span>
                <div className="absolute inset-0 bg-white/30 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-in-out rounded-full"></div>
              </a>
            </div>
          </div>

          {/* Mobile Menu Button */}
          <div className="md:hidden flex items-center">
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="text-gray-600 hover:text-primary focus:outline-none"
            >
              <span className="material-icons text-3xl">
                {isMenuOpen ? "close" : "menu"}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {isMenuOpen && (
        <div className="md:hidden bg-white border-b border-gray-100 py-4 px-4 space-y-4 shadow-xl">
          {navLinks.map((link) => (
            <a
              key={link.name}
              href={link.href}
              className={`block py-2 transition-colors font-medium ${activeSection === link.id ? "text-primary" : "text-gray-600"
                }`}
              onClick={() => setIsMenuOpen(false)}
            >
              {link.name}
            </a>
          ))}
          <a
            href="https://www.instagram.com/atlas.tech.col/"
            target="_blank"
            rel="noopener noreferrer"
            className="block w-full text-center bg-primary text-black px-6 py-3 rounded-lg font-bold hover:bg-opacity-90 transition-all"
            onClick={() => setIsMenuOpen(false)}
          >
            Contactar
          </a>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
