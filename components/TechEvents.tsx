import React, { useState, useEffect } from 'react';

interface TechEvent {
  id: string;
  name: string;
  date: string;
  endDate?: string;
  location: string;
  city: string;
  description: string;
  category: string;
  website: string;
  isVirtual?: boolean;
  isPending?: boolean;
}

const TechEvents: React.FC = () => {
  const [upcomingEvents, setUpcomingEvents] = useState<TechEvent[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);

  // Real tech events data for Colombia with official websites
  const allEvents: TechEvent[] = [
    {
      id: '1',
      name: 'ANDICOM',
      date: '2026-09-02',
      endDate: '2026-09-04',
      location: 'Las Américas Resort',
      city: 'Cartagena',
      description: 'Congreso internacional de TIC para actores clave de la Transformación Digital',
      category: 'Tecnología',
      website: 'https://www.andicom.co'
    },
    {
      id: '2',
      name: 'Colombia TechWeek',
      date: '2026-08-10',
      endDate: '2026-08-14',
      location: 'Múltiples sedes',
      city: 'Bogotá y Medellín',
      description: 'Semana tecnológica que conecta a quienes transforman el ecosistema tech latinoamericano',
      category: 'Tecnología',
      website: 'https://colombiatechweek.co'
    },
    {
      id: '3',
      name: 'STARTCO Medellín',
      date: '2026-04-16',
      endDate: '2026-04-17',
      location: 'Pabellón Amarillo',
      city: 'Medellín',
      description: 'Subasta de startups en vivo reuniendo inversionistas, empresas y emprendedores',
      category: 'Startups',
      website: 'https://startco.com.co'
    },
    {
      id: '4',
      name: 'Andina Link',
      date: '2026-03-09',
      endDate: '2026-03-12',
      location: 'Centro de Convenciones',
      city: 'Cartagena',
      description: 'Expo de telecomunicaciones, IoT, cloud computing y ciudades inteligentes',
      category: 'Telecomunicaciones',
      website: 'https://andinalink.com'
    },
    {
      id: '5',
      name: 'Smart City Expo Cali',
      date: '2026-09-30',
      endDate: '2026-10-01',
      location: 'Centro de Eventos',
      city: 'Cali',
      description: 'Encuentro internacional de innovación urbana, sostenibilidad y ciudades inteligentes',
      category: 'Ciudades Inteligentes',
      website: 'https://smartcityexpocali.com'
    }
  ];

  useEffect(() => {
    // Filter events to show upcoming ones and pending events
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const upcoming = allEvents
      .filter(event => {
        // Include pending events or events with future dates
        if (event.isPending) return true;
        const eventDate = new Date(event.date);
        return eventDate >= today;
      })
      .sort((a, b) => {
        // Pending events go to the end
        if (a.isPending && !b.isPending) return 1;
        if (!a.isPending && b.isPending) return -1;
        return new Date(a.date).getTime() - new Date(b.date).getTime();
      });

    setUpcomingEvents(upcoming);
  }, []);

  // Auto-play functionality
  useEffect(() => {
    if (!isAutoPlaying || upcomingEvents.length === 0) return;

    const interval = setInterval(() => {
      setCurrentIndex((prevIndex) => (prevIndex + 1) % upcomingEvents.length);
    }, 5000); // Change every 5 seconds

    return () => clearInterval(interval);
  }, [isAutoPlaying, upcomingEvents.length]);

  const goToPrevious = () => {
    const newIndex = currentIndex === 0 ? upcomingEvents.length - 1 : currentIndex - 1;
    setCurrentIndex(newIndex);
    setIsAutoPlaying(false);
    setTimeout(() => setIsAutoPlaying(true), 8000);
  };

  const goToNext = () => {
    const newIndex = (currentIndex + 1) % upcomingEvents.length;
    setCurrentIndex(newIndex);
    setIsAutoPlaying(false);
    setTimeout(() => setIsAutoPlaying(true), 8000);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const months = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];
    return {
      month: months[date.getMonth()],
      day: date.getDate()
    };
  };

  const getCategoryColor = (category: string) => {
    const colors: { [key: string]: string } = {
      'Transformación Digital': 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20',
      'Startups': 'bg-teal-500/10 text-teal-600 border-teal-500/20',
      'Tecnología': 'bg-primary/10 text-primary border-primary/20',
      'Cloud & Data': 'bg-green-500/10 text-green-600 border-green-500/20',
      'Desarrollo': 'bg-green-500/10 text-green-600 border-green-500/20',
      'Desarrollo Móvil & Kotlin': 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20',
      'Telecomunicaciones': 'bg-orange-500/10 text-orange-600 border-orange-500/20',
      'Ciudades Inteligentes': 'bg-teal-500/10 text-teal-600 border-teal-500/20'
    };
    return colors[category] || 'bg-gray-500/10 text-gray-600 border-gray-500/20';
  };

  if (upcomingEvents.length === 0) {
    return null;
  }

  return (
    <section className="py-12 md:py-20 bg-gradient-to-br from-white/40 to-transparent overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8 md:mb-12">
          <div className="inline-block mb-3 md:mb-4">
            <span className="px-4 md:px-6 py-1.5 md:py-2 bg-primary/10 text-primary rounded-full text-xs md:text-sm font-bold uppercase tracking-wider">
              Próximos Eventos
            </span>
          </div>
          <h2 className="text-3xl md:text-6xl font-black text-gray-900 mb-3 md:mb-4">
            Eventos <span className="text-primary">Tecnológicos</span>
          </h2>
          <p className="text-base md:text-xl text-gray-600 max-w-3xl">
            Mantente al día con las principales ferias y conferencias tech en Colombia
          </p>
        </div>

        {/* Events Carousel - Single Card Display */}
        <div className="relative">
          {/* Main Carousel Container */}
          <div className="relative min-h-[480px] md:min-h-[520px] flex items-center justify-center">
            {upcomingEvents.map((event, index) => {
              const dateInfo = formatDate(event.date);
              return (
                <div
                  key={event.id}
                  className={`absolute inset-0 flex items-center justify-center transition-all duration-700 ease-in-out ${
                    index === currentIndex
                      ? 'opacity-100 scale-100 z-10'
                      : 'opacity-0 scale-95 pointer-events-none z-0'
                  }`}
                >
                  <div className="w-full max-w-md mx-auto px-4">
                    <div className={`relative bg-white border ${event.isPending ? 'border-orange-300' : 'border-gray-200/50'} rounded-2xl md:rounded-3xl p-6 md:p-8 shadow-2xl`}>
                      {/* Pending Event Banner */}
                      {event.isPending && (
                        <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-20 px-4 py-1.5 bg-gradient-to-r from-orange-500 to-orange-600 text-white rounded-full shadow-lg">
                          <p className="text-[10px] md:text-xs font-bold whitespace-nowrap flex items-center gap-1">
                            <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                            </svg>
                            Revisar frecuentemente para Expo 2026
                          </p>
                        </div>
                      )}

                      {/* Date Badge or Pending Icon */}
                      {!event.isPending ? (
                        <div className="absolute -top-4 -right-4 w-20 h-20 md:w-24 md:h-24 bg-primary rounded-2xl shadow-lg flex flex-col items-center justify-center text-white">
                          <span className="text-xs font-bold uppercase">{dateInfo.month}</span>
                          <span className="text-3xl md:text-4xl font-black leading-none">{dateInfo.day}</span>
                        </div>
                      ) : (
                        <div className="absolute -top-4 -right-4 w-20 h-20 md:w-24 md:h-24 bg-orange-500 rounded-2xl shadow-lg flex items-center justify-center text-white">
                          <svg className="w-10 h-10 md:w-12 md:h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                        </div>
                      )}

                      {/* Category Badge */}
                      <div className="mb-4 mt-2">
                        <span className={`inline-block px-4 py-1.5 rounded-full text-xs font-bold border ${getCategoryColor(event.category)}`}>
                          {event.category}
                        </span>
                      </div>

                      {/* Event Name */}
                      <h3 className="text-2xl md:text-3xl font-black text-gray-900 mb-3 pr-16 md:pr-20">
                        {event.name}
                      </h3>

                      {/* Location */}
                      <div className="flex items-center gap-3 mb-4 text-gray-600">
                        <svg className="w-6 h-6 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                        <div className="flex-1">
                          <p className="font-semibold text-base">{event.city}</p>
                          {!event.isVirtual && (
                            <p className={`text-sm ${event.isPending ? 'text-orange-600 font-medium' : 'text-gray-500'}`}>{event.location}</p>
                          )}
                          {event.isVirtual && (
                            <p className="text-sm text-primary font-medium">Evento Virtual</p>
                          )}
                        </div>
                      </div>

                      {/* Description */}
                      <p className="text-gray-600 text-sm md:text-base leading-relaxed mb-6">
                        {event.description}
                      </p>

                      {/* CTA Button */}
                      <a
                        href={event.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`inline-flex items-center gap-2 px-6 py-3 ${event.isPending ? 'bg-orange-500/10 hover:bg-orange-500 text-orange-600 hover:text-white' : 'bg-primary/10 hover:bg-primary text-primary hover:text-white'} rounded-xl font-bold text-sm transition-all duration-300 group/btn hover:scale-105 active:scale-95`}
                      >
                        <span>Más información</span>
                        <svg className="w-4 h-4 transform group-hover/btn:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                      </a>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Navigation Arrows */}
          {upcomingEvents.length > 1 && (
            <>
              <button
                onClick={goToPrevious}
                className="hidden md:flex absolute left-4 top-1/2 -translate-y-1/2 w-12 h-12 bg-white/90 hover:bg-white rounded-full shadow-lg items-center justify-center transition-all hover:scale-110 z-20"
                aria-label="Evento anterior"
              >
                <svg className="w-6 h-6 text-gray-900" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
              </button>
              <button
                onClick={goToNext}
                className="hidden md:flex absolute right-4 top-1/2 -translate-y-1/2 w-12 h-12 bg-white/90 hover:bg-white rounded-full shadow-lg items-center justify-center transition-all hover:scale-110 z-20"
                aria-label="Siguiente evento"
              >
                <svg className="w-6 h-6 text-gray-900" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </>
          )}

          {/* Dots Indicator */}
          <div className="flex justify-center gap-3 mt-8">
            {upcomingEvents.map((_, index) => (
              <button
                key={index}
                onClick={() => {
                  setCurrentIndex(index);
                  setIsAutoPlaying(false);
                  setTimeout(() => setIsAutoPlaying(true), 8000);
                }}
                className={`transition-all duration-300 rounded-full ${
                  index === currentIndex
                    ? 'w-12 h-3 bg-primary'
                    : 'w-3 h-3 bg-gray-300 hover:bg-gray-400'
                }`}
                aria-label={`Ir al evento ${index + 1}`}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default TechEvents;
