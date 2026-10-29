import { Document, Packer, Paragraph, TextRun, HeadingLevel } from "docx";
import { EditableResumeData } from "../types";

export async function exportResumeToDocx(resume: EditableResumeData): Promise<Blob> {
  const sections: Paragraph[] = [];

  // Candidate Name Header
  sections.push(
    new Paragraph({
      children: [
        new TextRun({
          text: resume.name.toUpperCase(),
          bold: true,
          size: 32, // 16pt
          font: "Times New Roman",
        }),
      ],
      spacing: { after: 120 },
    })
  );

  // Subtitle & Contact
  const contactParts = [
    resume.title,
    resume.location,
    resume.phone,
    resume.email,
    resume.linkedin,
    resume.github,
  ].filter(Boolean);

  sections.push(
    new Paragraph({
      children: [
        new TextRun({
          text: contactParts.join(" | "),
          size: 20, // 10pt
          font: "Times New Roman",
        }),
      ],
      spacing: { after: 240 },
    })
  );

  // Helper for section headings
  const addSectionHeading = (title: string) => {
    sections.push(
      new Paragraph({
        children: [
          new TextRun({
            text: title.toUpperCase(),
            bold: true,
            size: 24, // 12pt
            font: "Times New Roman",
          }),
        ],
        spacing: { before: 240, after: 120 },
      })
    );
  };

  // Professional Summary
  if (resume.summary) {
    addSectionHeading("Professional Summary");
    sections.push(
      new Paragraph({
        children: [
          new TextRun({
            text: resume.summary,
            size: 21,
            font: "Times New Roman",
          }),
        ],
        spacing: { after: 200 },
      })
    );
  }

  // Technical Skills
  if (resume.skills && resume.skills.length > 0) {
    addSectionHeading("Technical Skills & Core Competencies");
    resume.skills.forEach((cat) => {
      sections.push(
        new Paragraph({
          children: [
            new TextRun({
              text: `${cat.category}: `,
              bold: true,
              size: 21,
              font: "Times New Roman",
            }),
            new TextRun({
              text: cat.items.join(", "),
              size: 21,
              font: "Times New Roman",
            }),
          ],
          spacing: { after: 80 },
        })
      );
    });
  }

  // Experience
  if (resume.experiences && resume.experiences.length > 0) {
    addSectionHeading("Professional Experience");
    resume.experiences.forEach((exp) => {
      sections.push(
        new Paragraph({
          children: [
            new TextRun({
              text: exp.role.toUpperCase(),
              bold: true,
              size: 22,
              font: "Times New Roman",
            }),
            new TextRun({
              text: ` — ${exp.company}`,
              size: 22,
              font: "Times New Roman",
            }),
            new TextRun({
              text: ` (${exp.duration}${exp.location ? `, ${exp.location}` : ""})`,
              italics: true,
              size: 20,
              font: "Times New Roman",
            }),
          ],
          spacing: { before: 160, after: 80 },
        })
      );

      exp.bullets.forEach((bullet) => {
        sections.push(
          new Paragraph({
            children: [
              new TextRun({
                text: bullet,
                size: 21,
                font: "Times New Roman",
              }),
            ],
            bullet: { level: 0 },
            spacing: { after: 60 },
          })
        );
      });
    });
  }

  // Key Projects
  if (resume.projects && resume.projects.length > 0) {
    addSectionHeading("Key Technical Projects");
    resume.projects.forEach((proj) => {
      sections.push(
        new Paragraph({
          children: [
            new TextRun({
              text: proj.name.toUpperCase(),
              bold: true,
              size: 22,
              font: "Times New Roman",
            }),
            new TextRun({
              text: proj.techStack ? ` [${proj.techStack}]` : "",
              italics: true,
              size: 20,
              font: "Times New Roman",
            }),
            new TextRun({
              text: proj.duration ? ` (${proj.duration})` : "",
              size: 20,
              font: "Times New Roman",
            }),
          ],
          spacing: { before: 160, after: 80 },
        })
      );

      proj.bullets.forEach((bullet) => {
        sections.push(
          new Paragraph({
            children: [
              new TextRun({
                text: bullet,
                size: 21,
                font: "Times New Roman",
              }),
            ],
            bullet: { level: 0 },
            spacing: { after: 60 },
          })
        );
      });
    });
  }

  // Education
  if (resume.education && resume.education.length > 0) {
    addSectionHeading("Education");
    resume.education.forEach((edu) => {
      sections.push(
        new Paragraph({
          children: [
            new TextRun({
              text: edu.degree,
              bold: true,
              size: 21,
              font: "Times New Roman",
            }),
            new TextRun({
              text: ` — ${edu.school}`,
              size: 21,
              font: "Times New Roman",
            }),
            new TextRun({
              text: ` (${edu.year})${edu.gpaOrHonors ? ` | ${edu.gpaOrHonors}` : ""}`,
              italics: true,
              size: 20,
              font: "Times New Roman",
            }),
          ],
          spacing: { after: 80 },
        })
      );
    });
  }

  // Certifications
  if (resume.certifications && resume.certifications.length > 0) {
    addSectionHeading("Certifications & Honors");
    resume.certifications.forEach((cert) => {
      sections.push(
        new Paragraph({
          children: [
            new TextRun({
              text: cert,
              size: 21,
              font: "Times New Roman",
            }),
          ],
          bullet: { level: 0 },
          spacing: { after: 60 },
        })
      );
    });
  }

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: 720, // 0.5 inch
              bottom: 720,
              left: 720,
              right: 720,
            },
          },
        },
        children: sections,
      },
    ],
  });

  return await Packer.toBlob(doc);
}
