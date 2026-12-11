import cabuyaoHospital from '../assets/cabuyao-hospital.jpg'

export function FacilityBanner({ eyebrow, title, description, label, controls }) {
  return (
    <section className="facility-banner no-print" aria-label={label || title}>
      <img
        src={cabuyaoHospital}
        alt=""
        width="335"
        height="597"
        fetchPriority="high"
        className="facility-banner-img"
      />
      <div className="facility-banner-scrim" aria-hidden="true" />

      <div className="facility-banner-body">
        <span className="facility-eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>

      {controls && <div className="facility-banner-controls">{controls}</div>}
    </section>
  )
}
