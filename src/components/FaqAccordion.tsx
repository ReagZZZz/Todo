import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { FAQ_ITEMS } from '../data/practice';

export function FaqAccordion() {
  const [openId, setOpenId] = useState<string | null>(FAQ_ITEMS[0].id);

  return (
    <div className="faq-list">
      {FAQ_ITEMS.map((item) => {
        const isOpen = openId === item.id;
        return (
          <div key={item.id} className={`faq-item ${isOpen ? 'open' : ''}`}>
            <h3 style={{ margin: 0, fontSize: 'inherit' }}>
              <button
                type="button"
                id={`${item.id}-btn`}
                className="faq-trigger"
                aria-expanded={isOpen}
                aria-controls={`${item.id}-panel`}
                onClick={() => setOpenId(isOpen ? null : item.id)}
              >
                <span>{item.question}</span>
                <ChevronDown size={20} className="faq-chevron" aria-hidden="true" />
              </button>
            </h3>
            {isOpen && (
              <div
                id={`${item.id}-panel`}
                role="region"
                aria-labelledby={`${item.id}-btn`}
                className="faq-answer"
              >
                {item.answer}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
