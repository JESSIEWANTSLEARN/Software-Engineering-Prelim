import { ChevronDown } from 'lucide-react'

export function FAQAccordion({ questions = [] }) {
  if (questions.length === 0) {
    return null
  }

  return (
    <div className="faq-list">
      {questions.map((item) => (
        <details
          className="faq-item"
          key={item.question}
        >
          <summary className="faq-question">
            <span className="faq-question-text">
              {item.question}
            </span>

            <span className="faq-chevron" aria-hidden="true">
              <ChevronDown size={19} />
            </span>
          </summary>

          <div className="faq-answer">
            <p>{item.answer}</p>
          </div>
        </details>
      ))}
    </div>
  )
}