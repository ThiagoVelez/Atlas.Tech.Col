import React, { useState, useEffect } from 'react';
import { MapPin } from 'lucide-react';

interface City {
  name: string;
  image: string;
  description: string;
  detailedInfo: string;
  highlights: string[];
}

const CitiesCarousel: React.FC = () => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);

  const cities: City[] = [
    {
      name: 'La Unión',
      image: '/la-union-aerea.webp',
      description: 'Sede Principal - La Unión, Valle del Cauca',
      detailedInfo: 'La Unión representa la sede central de operaciones de Atlas Tech Col. Desde aquí articulamos el desarrollo de software a medida, soluciones de infraestructura cloud y tecnologías para el sector agroindustrial en toda Colombia.',
      highlights: ['Sede principal de operaciones', 'Desarrollo de software seguro', 'Innovación para el agro y la industria']
    },
    {
      name: 'Cali',
      image: '/cali.webp',
      description: 'Capital del Valle del Cauca - Nodo estratégico',
      detailedInfo: 'Cali constituye nuestro principal nodo de relacionamiento corporativo en el Valle del Cauca, facilitando la integración de soluciones digitales avanzadas con el sector productivo e industrial de la región.',
      highlights: ['Ecosistema empresarial dinámico', 'Alianzas tecnológicas activas', 'Conexión regional']
    },
    {
      name: 'Medellín',
      image: '/medellin.webp',
      description: 'Ciudad de la innovación y la eterna primavera',
      detailedInfo: 'Medellín se ha consolidado como la capital de la innovación en Colombia. Su transformación urbana y social la convierte en un referente latinoamericano de desarrollo tecnológico, con un ecosistema startup robusto y una cultura emprendedora excepcional.',
      highlights: ['Capital de la innovación', 'Ecosistema startup consolidado', 'Cultura emprendedora fuerte']
    },
    {
      name: 'Bogotá',
      image: '/bogota.webp',
      description: 'Capital de Colombia - Centro empresarial del país',
      detailedInfo: 'Como capital y centro económico de Colombia, Bogotá concentra las principales empresas del país y ofrece el mayor mercado para soluciones tecnológicas. Su diversidad empresarial y escala la hacen fundamental para nuestra estrategia de expansión nacional.',
      highlights: ['Mayor mercado empresarial', 'Centro económico nacional', 'Diversidad de industrias']
    },
    {
      name: 'Pereira',
      image: '/pereira.webp',
      description: 'Corazón del Eje Cafetero - Hub tecnológico emergente',
      detailedInfo: 'Pereira emerge como un hub tecnológico en el Eje Cafetero, combinando tradición cafetera con innovación digital. Su posición estratégica y creciente comunidad tech la convierten en un mercado clave para nuestra expansión regional.',
      highlights: ['Hub tecnológico emergente', 'Ubicación estratégica', 'Comunidad tech en crecimiento']
    },
    {
      name: 'Armenia',
      image: '/armenia.webp',
      description: 'Puerta del Quindío - Cultura cafetera y desarrollo',
      detailedInfo: 'Armenia, capital del Quindío, representa la perfecta fusión entre tradición cafetera y modernización. Su sector empresarial en crecimiento y apertura a la innovación la posicionan como un mercado prometedor para soluciones de software y modernización digital.',
      highlights: ['Tradición cafetera', 'Sector empresarial en crecimiento', 'Apertura a la innovación']
    },
    {
      name: 'Manizales',
      image: '/manizales.webp',
      description: 'Ciudad universitaria - Talento y conocimiento',
      detailedInfo: 'Manizales destaca por su fuerte tradición académica y universitaria, generando un flujo constante de talento calificado. Esta característica la convierte en un aliado natural para proyectos de innovación tecnológica que requieren capital humano especializado.',
      highlights: ['Tradición universitaria', 'Talento calificado', 'Investigación y desarrollo']
    }
  ];

  useEffect(() => {
    if (!isAutoPlaying) return;

    const interval = setInterval(() => {
      setCurrentIndex((prevIndex) => (prevIndex + 1) % cities.length);
    }, 4000);

    return () => clearInterval(interval);
  }, [isAutoPlaying, cities.length]);

  const goToSlide = (index: number) => {
    setCurrentIndex(index);
    setIsAutoPlaying(false);
    setTimeout(() => setIsAutoPlaying(true), 8000);
  };

  const goToPrevious = () => {
    setCurrentIndex((prevIndex) => (prevIndex - 1 + cities.length) % cities.length);
    setIsAutoPlaying(false);
    setTimeout(() => setIsAutoPlaying(true), 8000);
  };

  const goToNext = () => {
    setCurrentIndex((prevIndex) => (prevIndex + 1) % cities.length);
    setIsAutoPlaying(false);
    setTimeout(() => setIsAutoPlaying(true), 8000);
  };

  return (
    <section className="py-16 md:py-24 bg-gradient-to-br from-gray-50 to-white overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="inline-block mb-4">
            <span className="px-6 py-2 bg-primary/10 text-primary rounded-full text-sm font-bold uppercase tracking-wider">
              Expansión Nacional
            </span>
          </div>
          <h2 className="text-4xl md:text-6xl font-black text-gray-900 mb-4">
            Nuestras Ciudades <span className="text-primary">Meta</span>
          </h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Llevando la transformación digital a las principales ciudades de Colombia
          </p>
        </div>

        {/* Carousel Container */}
        <div className="relative">
          {/* Main Carousel */}
          <div className="relative h-[400px] md:h-[500px] rounded-3xl overflow-hidden shadow-2xl">
            {cities.map((city, index) => (
              <div
                key={city.name}
                className={`absolute inset-0 transition-all duration-700 ease-in-out ${
                  index === currentIndex
                    ? 'opacity-100 scale-100'
                    : 'opacity-0 scale-95 pointer-events-none'
                }`}
              >
                {/* City Image */}
                <div className="relative w-full h-full">
                  <img
                    src={city.image}
                    alt={city.name}
                    className="w-full h-full object-cover"
                  />
                  {/* Gradient Overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent"></div>
                  
                  {/* City Info */}
                  <div className="absolute bottom-0 left-0 right-0 p-8 md:p-12">
                    <div className="max-w-2xl">
                      <h3 className="text-4xl md:text-6xl font-black text-white mb-3">
                        {city.name}
                      </h3>
                      <p className="text-lg md:text-xl text-white/90 font-medium">
                        {city.description}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Navigation Arrows */}
          <button
            onClick={goToPrevious}
            className="hidden md:flex absolute left-4 top-1/2 -translate-y-1/2 w-12 h-12 bg-white/90 hover:bg-white rounded-full shadow-lg items-center justify-center transition-all hover:scale-110 z-10"
            aria-label="Previous city"
          >
            <svg className="w-6 h-6 text-gray-900" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <button
            onClick={goToNext}
            className="hidden md:flex absolute right-4 top-1/2 -translate-y-1/2 w-12 h-12 bg-white/90 hover:bg-white rounded-full shadow-lg items-center justify-center transition-all hover:scale-110 z-10"
            aria-label="Next city"
          >
            <svg className="w-6 h-6 text-gray-900" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>

          {/* Dots Indicator */}
          <div className="flex justify-center gap-3 mt-8">
            {cities.map((city, index) => (
              <button
                key={city.name}
                onClick={() => goToSlide(index)}
                className={`transition-all duration-300 rounded-full ${
                  index === currentIndex
                    ? 'w-12 h-3 bg-primary'
                    : 'w-3 h-3 bg-gray-300 hover:bg-gray-400'
                }`}
                aria-label={`Go to ${city.name}`}
              />
            ))}
          </div>
        </div>

        {/* City Cards Preview */}
        <div className="grid grid-cols-2 md:grid-cols-6 gap-4 mt-12">
          {cities.map((city, index) => (
            <button
              key={city.name}
              onClick={() => goToSlide(index)}
              className={`relative group overflow-hidden rounded-2xl transition-all duration-300 ${
                index === currentIndex
                  ? 'ring-4 ring-primary shadow-xl scale-105'
                  : 'hover:scale-105 hover:shadow-lg'
              }`}
            >
              <div className="aspect-[4/3] relative">
                <img
                  src={city.image}
                  alt={city.name}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent"></div>
                <div className="absolute bottom-0 left-0 right-0 p-3">
                  <p className="text-white font-bold text-sm md:text-base">{city.name}</p>
                </div>
              </div>
            </button>
          ))}
        </div>

        {/* Dynamic City Information Section */}
        <div className="mt-8 relative">
          <div className="relative bg-white/80 backdrop-blur-sm border border-gray-200/50 rounded-3xl p-8 shadow-lg">
            {cities.map((city, index) => (
              <div
                key={city.name}
                className={`transition-all duration-500 ${
                  index === currentIndex
                    ? 'opacity-100 block'
                    : 'opacity-0 hidden'
                }`}
              >
                <div className="flex items-start gap-4 mb-6">
                  <div className="w-14 h-14 bg-primary/10 rounded-2xl flex items-center justify-center flex-shrink-0">
                    <MapPin size={30} className="text-emerald-700" aria-hidden="true" />
                  </div>
                  <div className="flex-1">
                    <h4 className="text-2xl md:text-3xl font-black text-gray-900 mb-2">
                      {city.name}
                    </h4>
                    <p className="text-gray-600 text-base md:text-lg leading-relaxed">
                      {city.detailedInfo}
                    </p>
                  </div>
                </div>

                {/* Highlights */}
                <div className="grid md:grid-cols-3 gap-4">
                  {city.highlights.map((highlight, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-3 bg-primary/5 rounded-xl p-4 border border-primary/10"
                    >
                      <div className="w-2 h-2 bg-primary rounded-full flex-shrink-0"></div>
                      <span className="text-gray-700 font-medium text-sm md:text-base">
                        {highlight}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default CitiesCarousel;
