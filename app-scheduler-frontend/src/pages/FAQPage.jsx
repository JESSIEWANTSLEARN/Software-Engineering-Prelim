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
import cabuyaoHospital from '../assets/cabuyao-hospital.jpg'
import { FAQAccordion } from '../components/FAQAccordion'
import { PublicPageShell } from '../components/PublicPageShell'
import { ROLE_HOME } from '../constants/cabuyao'
import { FAQ_CATEGORIES } from '../constants/faqData'
import { useAuth } from '../context/useAuth'

// Icons are mapped locally instead of dynamically importing packages.
const CATEGORY_ICONS = {
  'user-round': UserRound,
  'calendar-days': CalendarDays,
  'shield-check': ShieldCheck,
  'file-check': FileCheck2,
  'circle-help': CircleHelp,
}

export function FAQPage() {
  const { user, loading } = useAuth()
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('all')

  const dashboardPath = user ? ROLE_HOME[user.role] || '/resident' : '/login'

  // Filter questions based on the search text and selected category.
  const filteredCategories = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()

    return FAQ_CATEGORIES.filter(
      (category) => selectedCategory === 'all' || category.id === selectedCategory,
    )
      .map((category) => ({
        ...category,
        questions: category.questions.filter((item) => {
          const searchableText = [category.label, item.question, item.answer]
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

  const navActions = loading ? (
    <span className="civic-nav-loading" aria-live="polite">
      Checking session...
    </span>
  ) : user ? (
    <Link to={dashboardPath} className="civic-nav-pill active">
      Back to Dashboard
    </Link>
  ) : (
    <>
      <Link to="/login" className="civic-nav-pill">
        Sign In
      </Link>
      <Link to="/register" className="civic-nav-pill active">
        Create Account
      </Link>
    </>
  )

  return (
    <PublicPageShell
      title="Help & FAQ · Cabuyao HAIN Center"
      mainId="faq-main-content"
      skipLabel="Skip to main content"
      brandTo={dashboardPath}
      navActions={navActions}
      pageClassName="faq-page"
      mainClassName="faq-main"
    >
        {/* HERO AND SEARCH */}
        <section className="faq-hero">
          <img
            src={cabuyaoHospital}
            alt=""
            width="335"
            height="597"
            fetchPriority="high"
            className="faq-hero-img"
          />
          <div className="faq-hero-scrim" aria-hidden="true" />
          <div className="faq-hero-content">
            <span className="faq-eyebrow">
              <CircleHelp size={15} aria-hidden="true" />
              HAIN CENTER HELP CENTER
            </span>

            <h1>How can we help you?</h1>

            <p>
              Find answers to common questions about appointments, daily service availability,
              priority queues, and medical assistance requirements.
            </p>

            {/* SEARCH BAR */}
            <search className="faq-search">
              <Search size={20} className="faq-search-icon" aria-hidden="true" />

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
                  <X size={18} aria-hidden="true" />
                </button>
              )}
            </search>

            <span id="faq-search-hint" className="faq-search-hint">
              Search for topics such as booking, priority scores, or required documents.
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
              className={`faq-category-button ${selectedCategory === 'all' ? 'active' : ''}`}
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
              const Icon = CATEGORY_ICONS[category.icon] || CircleHelp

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
                    <small>{category.questions.length} questions</small>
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
              <p>Find helpful information about using the HAIN Center portal.</p>
            </div>

            <span className="faq-result-count">
              {resultCount} {resultCount === 1 ? 'result' : 'results'}
            </span>
          </div>

          {/* LIVE SEARCH RESULT ANNOUNCEMENT */}
          <p className="visually-hidden" role="status" aria-live="polite">
            {resultCount} matching questions found.
          </p>

          {filteredCategories.length > 0 ? (
            <div className="faq-sections">
              {filteredCategories.map((category) => {
                const Icon = CATEGORY_ICONS[category.icon] || CircleHelp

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
                        <h3 id={`faq-heading-${category.id}`}>{category.label}</h3>

                        <span>
                          {category.questions.length}{' '}
                          {category.questions.length === 1 ? 'question' : 'questions'}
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
                We could not find an answer matching &ldquo;{searchQuery}&rdquo; in this category.
                Try another keyword or browse all questions.
              </p>

              <button type="button" className="btn btn-primary" onClick={handleClearSearch}>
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
              For concerns that are not covered in this Help Center, approach the appropriate HAIN
              Center personnel through the facility&apos;s official channels.
            </p>
          </div>

          <Link to={dashboardPath} className="faq-assistance-link">
            {!loading && user ? 'Return to Dashboard' : 'Return to Portal'}
          </Link>
        </section>
    </PublicPageShell>
  )
}