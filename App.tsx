
import React, { useState } from 'react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import TechEvents from './components/TechEvents';
import Solutions from './components/Solutions';
import Projects from './components/Projects';
import CitiesCarousel from './components/CitiesCarousel';
import MissionVision from './components/MissionVision';
import About from './components/About';
import CTA from './components/CTA';
import Footer from './components/Footer';
import BackToTop from './components/BackToTop';


const App = () => {
  const [hasActiveModal, setHasActiveModal] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-white relative overflow-x-hidden">
      {/* Dynamic Background Layer - Optimized Performance */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden select-none">
        {/* Large Primary Liquid Blob */}
        <div 
          className="absolute top-[-10%] left-[-10%] w-[60vw] h-[60vw] bg-primary/5 animated-blob animate-liquid"
          style={{ animationDuration: '25s' }}
        ></div>
        
        {/* Soft Blue Secondary Blob */}
        <div 
          className="absolute bottom-[10%] right-[-10%] w-[50vw] h-[50vw] bg-blue-400/5 animated-blob animate-liquid"
          style={{ animationDuration: '30s', animationDirection: 'reverse', animationDelay: '-5s' }}
        ></div>

        {/* Center Accent Blob */}
        <div 
          className="absolute top-[30%] left-[40%] w-[40vw] h-[40vw] bg-primary/3 animated-blob animate-liquid"
          style={{ animationDuration: '22s', animationDelay: '-12s' }}
        ></div>

        {/* Subtle Static Gradient for depth */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(255,255,255,0)_0%,rgba(255,255,255,0.8)_100%)]"></div>
      </div>

      <Navbar hideOnMobile={hasActiveModal} />
      
      <main className="flex-grow relative z-10">
        <section id="home">
          <Hero />
        </section>
        
        <section id="eventos">
          <TechEvents />
        </section>


        <section id="servicios">
          <Solutions onModalStateChange={setHasActiveModal} />
        </section>

        <section id="proyectos">
          <Projects />
        </section>

        <section id="ciudades">
          <CitiesCarousel />
        </section>

        <section id="mision-vision">
          <MissionVision />
        </section>

        <section id="nosotros">
          <About />
        </section>
        
        <section id="contacto">
          <CTA />
        </section>
      </main>

      <Footer />
      <BackToTop hideOnMobile={hasActiveModal} />
    </div>
  );
};

export default App;
