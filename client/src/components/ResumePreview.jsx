import { DEFAULT_SECTION_ORDER } from '../utils/resumeDefaults';

export function ResumePreview({ resume, mini = false }) {
  const template = resume?.selectedTemplate || 'classic-professional';
  const pi = resume?.personalInformation || {};
  const isModern = template === 'modern-developer';

  const contactItems = [
    pi.email,
    pi.phone,
    pi.location,
    pi.linkedin,
    pi.github,
    pi.portfolio,
  ].filter((v) => v && v.trim());

  const order =
    Array.isArray(resume?.sectionOrder) && resume.sectionOrder.length > 0
      ? resume.sectionOrder
      : DEFAULT_SECTION_ORDER;

  const sections = {
    summary: () =>
      resume?.professionalSummary?.trim() ? (
        <section key="summary" className="rv-section">
          <h2 className="rv-section-title">Professional Summary</h2>
          <p className="rv-summary">{resume.professionalSummary}</p>
        </section>
      ) : null,

    education: () => {
      const items = (resume?.education || []).filter((e) => e.institution || e.degree);
      if (!items.length) return null;
      return (
        <section key="education" className="rv-section">
          <h2 className="rv-section-title">Education</h2>
          {items.map((edu, idx) => (
            <div key={idx} className="rv-entry">
              <div className="rv-row">
                <span className="rv-entry-title">
                  {[edu.degree, edu.fieldOfStudy].filter(Boolean).join(' in ') || edu.institution}
                </span>
                <span className="rv-entry-date">
                  {[edu.startDate, edu.endDate].filter(Boolean).join(' – ')}
                </span>
              </div>
              <div className="rv-entry-sub">
                {[edu.institution, edu.location, edu.gpa ? `GPA: ${edu.gpa}` : '']
                  .filter(Boolean)
                  .join(' • ')}
              </div>
              {Array.isArray(edu.highlights) && edu.highlights.filter(Boolean).length > 0 ? (
                <ul className="rv-bullets">
                  {edu.highlights.filter(Boolean).map((h, i) => (
                    <li key={i}>{h}</li>
                  ))}
                </ul>
              ) : null}
            </div>
          ))}
        </section>
      );
    },

    skills: () => {
      const groups = (resume?.skills || []).filter((g) => Array.isArray(g.items) && g.items.some((i) => i?.trim()));
      if (!groups.length) return null;
      return (
        <section key="skills" className="rv-section">
          <h2 className="rv-section-title">Technical Skills</h2>
          {groups.map((group, idx) => {
            const validItems = group.items.filter((i) => i?.trim());
            if (isModern && !mini) {
              return (
                <div key={idx} className="rv-skill-line">
                  {group.category ? <span className="rv-skill-cat">{group.category}</span> : null}
                  <div className="rv-tag-list">
                    {validItems.map((item, i) => (
                      <span key={i} className="rv-tag">
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
              );
            }
            return (
              <p key={idx} className="rv-skill-line">
                {group.category ? <span className="rv-skill-cat">{group.category}: </span> : null}
                <span>{validItems.join(', ')}</span>
              </p>
            );
          })}
        </section>
      );
    },

    experience: () => {
      const items = (resume?.experience || []).filter((e) => e.company || e.position);
      if (!items.length) return null;
      return (
        <section key="experience" className="rv-section">
          <h2 className="rv-section-title">Work Experience</h2>
          {items.map((exp, idx) => (
            <div key={idx} className="rv-entry">
              <div className="rv-row">
                <span className="rv-entry-title">{exp.position || exp.company}</span>
                <span className="rv-entry-date">
                  {[exp.startDate, exp.current ? 'Present' : exp.endDate].filter(Boolean).join(' – ')}
                </span>
              </div>
              <div className="rv-entry-sub">
                {[exp.company, exp.location].filter(Boolean).join(' • ')}
              </div>
              {Array.isArray(exp.bullets) && exp.bullets.filter(Boolean).length > 0 ? (
                <ul className="rv-bullets">
                  {exp.bullets.filter(Boolean).map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
              ) : null}
            </div>
          ))}
        </section>
      );
    },

    projects: () => {
      const items = (resume?.projects || []).filter((p) => p.name);
      if (!items.length) return null;
      return (
        <section key="projects" className="rv-section">
          <h2 className="rv-section-title">Projects</h2>
          {items.map((proj, idx) => (
            <div key={idx} className="rv-entry">
              <div className="rv-row">
                <span className="rv-entry-title">{proj.name}</span>
                <span className="rv-entry-date">
                  {[proj.startDate, proj.endDate].filter(Boolean).join(' – ')}
                </span>
              </div>
              {(proj.role || proj.technologies?.filter(Boolean).length > 0) ? (
                <div className="rv-entry-sub">
                  {[
                    proj.role,
                    Array.isArray(proj.technologies) ? proj.technologies.filter(Boolean).join(', ') : '',
                  ]
                    .filter(Boolean)
                    .join(' | ')}
                </div>
              ) : null}
              {Array.isArray(proj.bullets) && proj.bullets.filter(Boolean).length > 0 ? (
                <ul className="rv-bullets">
                  {proj.bullets.filter(Boolean).map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
              ) : null}
            </div>
          ))}
        </section>
      );
    },

    certifications: () => {
      const items = (resume?.certifications || []).filter((c) => c.name);
      if (!items.length) return null;
      return (
        <section key="certifications" className="rv-section">
          <h2 className="rv-section-title">Certifications</h2>
          {items.map((cert, idx) => (
            <div key={idx} className="rv-entry">
              <div className="rv-row">
                <span className="rv-entry-title">
                  {cert.name}
                  {cert.issuer ? <span style={{ fontWeight: 400, color: '#475569' }}> — {cert.issuer}</span> : null}
                </span>
                <span className="rv-entry-date">{cert.date}</span>
              </div>
            </div>
          ))}
        </section>
      );
    },

    achievements: () => {
      const items = (resume?.achievements || []).filter((a) => a?.trim());
      if (!items.length) return null;
      return (
        <section key="achievements" className="rv-section">
          <h2 className="rv-section-title">Achievements</h2>
          <ul className="rv-bullets">
            {items.map((a, i) => (
              <li key={i}>{a}</li>
            ))}
          </ul>
        </section>
      );
    },

    languages: () => {
      const items = (resume?.languages || []).filter((l) => l.name);
      if (!items.length) return null;
      return (
        <section key="languages" className="rv-section">
          <h2 className="rv-section-title">Languages</h2>
          <p className="rv-skill-line">
            {items.map((l) => (l.proficiency ? `${l.name} (${l.proficiency})` : l.name)).join(' • ')}
          </p>
        </section>
      );
    },
  };

  const renderedSections = order.map((key) => (sections[key] ? sections[key]() : null)).filter(Boolean);

  return (
    <article
      className={`resume-paper tpl-${template} ${mini ? 'resume-paper-mini' : ''}`.trim()}
      aria-label="Live resume preview"
    >
      <header className="rv-header">
        <h1 className="rv-name">{pi.fullName?.trim() || 'Your Full Name'}</h1>
        {pi.headline?.trim() ? <p className="rv-headline">{pi.headline}</p> : null}
        {contactItems.length > 0 ? (
          <div className="rv-contact-row">
            {contactItems.map((item, idx) => (
              <span key={idx}>{item}</span>
            ))}
          </div>
        ) : !mini ? (
          <p className="rv-empty-hint" style={{ marginTop: 4, fontSize: 10 }}>
            Add your email, phone, location, and LinkedIn/GitHub links in Personal Information.
          </p>
        ) : null}
      </header>

      {renderedSections.length > 0 ? (
        renderedSections
      ) : (
        <p className="rv-empty-hint" style={{ marginTop: 24 }}>
          Start filling out your sections on the left to see your resume take shape in real time.
        </p>
      )}
    </article>
  );
}
