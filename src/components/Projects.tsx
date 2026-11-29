import { useState } from "react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { MdArrowOutward, MdExpandLess, MdExpandMore } from "react-icons/md";
import { FaGithub } from "react-icons/fa6";
import { GlassSection } from "./Glass";
import { Project, projects } from "../data/portfolioContent";
import { scrollToSection } from "./Navbar";
import { thumbProps } from "./utils/thumb";
import "./styles/Sections.css";

// How many projects show before "View all projects"
const PREVIEW_COUNT = 6;

// "Category · Status · Year", skipping any left blank
const metaOf = (project: Project) =>
  [project.category, project.status, project.year].filter(Boolean).join(" · ");

const Projects = () => {
  const [expanded, setExpanded] = useState(false);
  const shown = expanded ? projects : projects.slice(0, PREVIEW_COUNT);

  // Runs only on a click, never on page load (a load-time effect would
  // scroll the page away from the hero)
  const toggle = () => {
    const next = !expanded;
    setExpanded(next);
    // Next frame, once React has added or removed the cards
    requestAnimationFrame(() => {
      // The page got taller or shorter: let smooth scrolling and the scroll
      // animations measure it again
      ScrollTrigger.refresh();
      // After collapsing, bring the section back into view instead of
      // leaving the reader stranded further down the page
      if (!next) {
        scrollToSection("#projects");
      }
    });
  };

  return (
    <GlassSection
      id="projects"
      className="projects-section"
      title={
        <>
          My <span>Projects</span>
        </>
      }
    >
      <div className="projects-grid">
        {shown.map((project, index) => (
          <article
            // Every other row puts the text first, like a checkerboard
            className={`projects-item ${
              Math.floor(index / 2) % 2 ? "projects-item-flip" : ""
            } ${index >= PREVIEW_COUNT ? "projects-item-new" : ""}`}
            key={index}
          >
            {/* The photo, title and summary all open the project's page, like
                "Learn more". The photo's link is skipped by keyboard and screen
                readers, since the title's link right after it goes to the same place. */}
            <a
              href={`/projects/${project.slug}`}
              className="projects-media"
              tabIndex={-1}
              aria-hidden="true"
              data-cursor="disable"
            >
              {project.image ? (
                <img {...thumbProps(project.image)} alt="" loading="lazy" />
              ) : (
                <span>Add image</span>
              )}
            </a>
            <div className="projects-info">
              <a
                href={`/projects/${project.slug}`}
                className="projects-open"
                data-cursor="disable"
              >
                {metaOf(project) && (
                  <p className="projects-meta">{metaOf(project)}</p>
                )}
                <h3>{project.title}</h3>
                <p className="projects-desc">{project.summary}</p>
              </a>
              <div className="projects-links">
                <a
                  href={`/projects/${project.slug}`}
                  className="projects-learn"
                  data-cursor="disable"
                >
                  Learn more <MdArrowOutward />
                </a>
                {project.links.map((link, i) => (
                  <a
                    href={link.url}
                    target="_blank"
                    rel="noreferrer"
                    data-cursor="disable"
                    key={i}
                  >
                    {link.name} <MdArrowOutward />
                  </a>
                ))}
                {project.code === "none" ? null : project.code ? (
                  <a
                    href={project.code}
                    target="_blank"
                    rel="noreferrer"
                    data-cursor="disable"
                  >
                    <FaGithub /> Code <MdArrowOutward />
                  </a>
                ) : (
                  // No repo yet: show the button greyed out instead of a dead link
                  <span
                    className="projects-link-disabled"
                    title="Code coming soon"
                    aria-disabled="true"
                  >
                    <FaGithub /> Code
                  </span>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>
      {projects.length > PREVIEW_COUNT && (
        <div className="projects-more">
          <button
            type="button"
            className="glass-button"
            onClick={toggle}
            aria-expanded={expanded}
            data-cursor="disable"
          >
            {expanded ? (
              <>
                Show less <MdExpandLess />
              </>
            ) : (
              <>
                View all projects <MdExpandMore />
              </>
            )}
          </button>
        </div>
      )}
    </GlassSection>
  );
};

export default Projects;
