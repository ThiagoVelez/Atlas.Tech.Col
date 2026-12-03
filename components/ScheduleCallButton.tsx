import React from 'react';
import { CalendarClock } from 'lucide-react';
import { schedulingLink } from '../content/negocio';
import { saveContactDraft } from '../utils/contactDraft';
import { navigate } from '../utils/router';

export const SCHEDULE_SUBJECT = 'Agendar llamada gratuita (20 min)';

/**
 * "Agenda una llamada gratis". Con SCHEDULING_URL configurado abre el calendario;
 * sin él, lleva al formulario de contacto con el asunto y un mensaje base ya escritos.
 */
const ScheduleCallButton: React.FC<{ className?: string; label?: string; context?: string }> = ({
  className = '',
  label = 'Agendar llamada gratis',
  context,
}) => {
  const external = schedulingLink();

  if (external) {
    return (
      <a href={external} target="_blank" rel="noopener noreferrer" className={className}>
        <CalendarClock className="w-4 h-4 mr-2" aria-hidden="true" />
        <span>{label}</span>
      </a>
    );
  }

  const onClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    saveContactDraft({
      subject: SCHEDULE_SUBJECT,
      message:
        `Hola, quiero agendar una llamada de 20 minutos${context ? ` sobre ${context}` : ''}.\n\n` +
        'Mi proyecto en pocas palabras: \nDías y horas en que puedo hablar: ',
      notice: 'Completa tu disponibilidad y tus datos: te confirmamos la llamada por correo.',
    });
    navigate('/contacto');
  };

  return (
    <a href="/contacto" onClick={onClick} className={className}>
      <CalendarClock className="w-4 h-4 mr-2" aria-hidden="true" />
      <span>{label}</span>
    </a>
  );
};

export default ScheduleCallButton;
