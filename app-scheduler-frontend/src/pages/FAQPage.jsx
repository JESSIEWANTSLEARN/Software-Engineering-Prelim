import {
  CalendarDays,
  CircleHelp,
  FileCheck2,
  Search,
  ShieldCheck,
  UserRound,
  X,
} from 'lucide-react'

import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import { FAQAccordion } from '../components/FAQAccordion'
import hainLogo from '../assets/hain-logo.png'
import { FAQ_CATEGORIES } from '../constants/faqData'

// Icons are mapped locally instead of dynamically importing packages.
const CATEGORY_ICONS = {
  'user-round': UserRound,
  'calendar-days': CalendarDays,
  'shield-check': ShieldCheck,
  'file-check': FileCheck2,
  'circle-help': CircleHelp,
}

export function FAQPage() {
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('all')

  // Filter questions based on the search text and selected category.
  const filteredCategories = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()

    return FAQ_CATEGORIES
      .filter(
        (category) =>
          selectedCategory === 'all' ||
          category.id === selectedCategory,
      )
      .map((category) => ({
        ...category,
        questions: category.questions.filter((item) => {
          const searchableText = [
            category.label,
            item.question,
            item.answer,
          ]
            .join(' ')
            .toLowerCase()

          return searchableText.includes(query)
        }),
      }))
      .filter((category) => category.questions.length > 0)
  }, [searchQuery, selectedCategory])

  // Calculate the number of matching questions.
  const resultCount = filteredCategories.reduce(
    (total, category) => total + category.questions.length,
    0,
  )

  // Calculate all available questions.
  const totalQuestions = FAQ_CATEGORIES.reduce(
    (total, category) => total + category.questions.length,
    0,
  )

  function handleCategoryChange(categoryId) {
    setSelectedCategory(categoryId)
  }

  function handleClearSearch() {
    setSearchQuery('')
    setSelectedCategory('all')
  }

  return (
    <div className="faq-page">
      {/* =========================================
          PUBLIC NAVIGATION
      ========================================== */}
      <header className="faq-topbar">
        <Link
          to="/login"
          className="faq-brand"
          aria-label="Cabuyao HAIN Center home"
        >
          <div className="faq-brand-logo">
            <img
              src={hainLogo}
              alt="HAIN Center logo"
              width="162"
              height="104"
            />
          </div>

          <div className="faq-brand-text">
            <strong>Cabuyao HAIN Center</strong>
            <span>I.H.E.L.P. Community Health Services</span>
          </div>
        </Link>

        <nav className="faq-header-actions" aria-label="Public navigation">
          <Link to="/login" className="faq-nav-link">
            Sign In
          </Link>

          <Link
            to="/register"
            className="btn btn-primary faq-register-link"
          >
            Create Account
          </Link>
        </nav>
      </header>

      {/* =========================================
          MAIN FAQ CONTENT
      ========================================== */}
      <main className="faq-main">

        {/* HERO AND SEARCH */}
        <section className="faq-hero">
          <div className="faq-hero-content">
            <span className="faq-eyebrow">
              <CircleHelp size={15} aria-hidden="true" />
              HAIN CENTER HELP CENTER
            </span>

            <h1>How can we help you?</h1>

            <p>
              Find answers to common questions about appointments,
              daily service availability, priority queues, and
              medical assistance requirements.
            </p>

            {/* SEARCH BAR */}
            <div className="faq-search">
              <Search
                size={20}
                className="faq-search-icon"
                aria-hidden="true"
              />

              <input
                id="faq-search"
                type="search"
                placeholder="Search questions or keywords..."
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                aria-label="Search frequently asked questions"
                aria-describedby="faq-search-hint"
              />

              {searchQuery && (
                <button
                  type="button"
                  className="faq-search-clear"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                >
                  <X size={18} />
                </button>
              )}
            </div>

            <span id="faq-search-hint" className="faq-search-hint">
              Search for topics such as booking, priority scores,
              or required documents.
            </span>
          </div>
        </section>

        {/* CATEGORY FILTERS */}
        <section className="faq-categories-section">
          <div className="faq-section-heading">
            <div>
              <h2>Browse by Category</h2>
              <p>Choose a topic to find relevant answers.</p>
            </div>
          </div>

          <div
            className="faq-category-grid"
            role="group"
            aria-label="Filter FAQ by category"
          >
            {/* ALL QUESTIONS BUTTON */}
            <button
              type="button"
              className={`faq-category-button ${
                selectedCategory === 'all' ? 'active' : ''
              }`}
              aria-pressed={selectedCategory === 'all'}
              onClick={() => handleCategoryChange('all')}
            >
              <span className="faq-category-icon">
                <CircleHelp size={21} aria-hidden="true" />
              </span>

              <span className="faq-category-details">
                <strong>All Questions</strong>
                <small>{totalQuestions} questions</small>
              </span>
            </button>

            {/* CATEGORY BUTTONS */}
            {FAQ_CATEGORIES.map((category) => {
              const Icon =
                CATEGORY_ICONS[category.icon] || CircleHelp

              return (
                <button
                  key={category.id}
                  type="button"
                  className={`faq-category-button ${
                    selectedCategory === category.id ? 'active' : ''
                  }`}
                  aria-pressed={selectedCategory === category.id}
                  onClick={() => handleCategoryChange(category.id)}
                >
                  <span className="faq-category-icon">
                    <Icon size={21} aria-hidden="true" />
                  </span>

                  <span className="faq-category-details">
                    <strong>{category.label}</strong>
                    <small>
                      {category.questions.length} questions
                    </small>
                  </span>
                </button>
              )
            })}
          </div>
        </section>

        {/* FREQUENTLY ASKED QUESTIONS */}
        <section className="faq-content-section">
          <div className="faq-section-heading faq-results-heading">
            <div>
              <h2>Frequently Asked Questions</h2>
              <p>
                Find helpful information about using the HAIN Center portal.
              </p>
            </div>

            <span className="faq-result-count">
              {resultCount} {resultCount === 1 ? 'result' : 'results'}
            </span>
          </div>

          {/* LIVE SEARCH RESULT ANNOUNCEMENT */}
          <p
            className="visually-hidden"
            role="status"
            aria-live="polite"
          >
            {resultCount} matching questions found.
          </p>

          {filteredCategories.length > 0 ? (
            <div className="faq-sections">
              {filteredCategories.map((category) => {
                const Icon =
                  CATEGORY_ICONS[category.icon] || CircleHelp

                return (
                  <section
                    key={category.id}
                    className="faq-category-group"
                    aria-labelledby={`faq-heading-${category.id}`}
                  >
                    <div className="faq-category-heading">
                      <span className="faq-category-heading-icon">
                        <Icon size={19} aria-hidden="true" />
                      </span>

                      <div>
                        <h3 id={`faq-heading-${category.id}`}>
                          {category.label}
                        </h3>

                        <span>
                          {category.questions.length}{' '}
                          {category.questions.length === 1
                            ? 'question'
                            : 'questions'}
                        </span>
                      </div>
                    </div>

                    <FAQAccordion questions={category.questions} />
                  </section>
                )
              })}
            </div>
          ) : (
            /* EMPTY SEARCH RESULTS */
            <div className="faq-empty-state">
              <CircleHelp size={42} aria-hidden="true" />

              <h3>No matching questions found</h3>

              <p>
                We could not find an answer matching
                "{searchQuery}" in this category.
                Try another keyword or browse all questions.
              </p>

              <button
                type="button"
                className="btn btn-primary"
                onClick={handleClearSearch}
              >
                View All Questions
              </button>
            </div>
          )}
        </section>

        {/* ADDITIONAL HELP */}
        <section className="faq-assistance">
          <div className="faq-assistance-icon">
            <CircleHelp size={25} aria-hidden="true" />
          </div>

          <div className="faq-assistance-content">
            <h2>Still need assistance?</h2>

            <p>
              For concerns that are not covered in this Help Center,
              approach the appropriate HAIN Center personnel through
              the facility's official channels.
            </p>
          </div>

          <Link to="/login" className="faq-assistance-link">
            Return to Portal
          </Link>
        </section>

      </main>

      {/* =========================================
          FOOTER
      ========================================== */}
      <footer className="faq-footer">
        <p>
          <strong>Cabuyao HAIN Center</strong>
        </p>

        <p>
          CSP109 Software Engineering 1 · Group 11 · University of Cabuyao
        </p>

        <span>
          Community Health Appointment Scheduling System
        </span>
      </footer>
    </div>
  )
}