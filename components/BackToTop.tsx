
import React, { useState, useEffect } from 'react';
import { ChevronUp as IconChevronUp } from 'lucide-react';

const BackToTop: React.FC<{ hideOnMobile?: boolean }> = ({ hideOnMobile = false }) => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const toggleVisibility = () => {
      if (window.pageYOffset > 500) {
        setIsVisible(true);
      } else {
        setIsVisible(false);
      }
    };

    window.addEventListener('scroll', toggleVisibility, { passive: true });
    return () => window.removeEventListener('scroll', toggleVisibility);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  };

  return (
    <button
      onClick={scrollToTop}
      aria-label="Volver arriba"
      tabIndex={isVisible ? 0 : -1}
      className={`fixed bottom-20 sm:bottom-28 right-4 sm:right-6 w-14 h-14 sm:w-12 sm:h-12 bg-gray-900 text-white rounded-full shadow-lg z-40 flex items-center justify-center transition-all duration-300 transform ${
        isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10 pointer-events-none'
      } ${hideOnMobile ? 'hidden' : ''} hover:scale-110 active:scale-95`}
    >
      <IconChevronUp className="w-6 h-6 sm:w-5 sm:h-5 shrink-0" aria-hidden="true" />
    </button>
  );
};

export default BackToTop;
