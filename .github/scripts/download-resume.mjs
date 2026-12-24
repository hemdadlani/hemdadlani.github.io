import { writeFile } from 'node:fs/promises';

const token = process.env.RESUME_READ_TOKEN;
if (!token) {
  console.log('::notice::RESUME_READ_TOKEN is unset. Building without a résumé.');
} else {
  const response = await fetch(
    'https://api.github.com/repos/hemdadlani/Resume/contents/public/resume.pdf?ref=main',
    {
      redirect: 'error',
      headers: {
        Accept: 'application/vnd.github.raw+json',
        Authorization: `Bearer ${token}`,
      },
    },
  );
  if (!response.ok) {
    throw new Error(`Résumé download failed (HTTP ${response.status}). Check public/resume.pdf on main and RESUME_READ_TOKEN.`);
  }
  const pdf = Buffer.from(await response.arrayBuffer());
  if (!pdf.subarray(0, 5).equals(Buffer.from('%PDF-')) || !pdf.subarray(-1024).includes('%%EOF')) {
    throw new Error('Expected a complete PDF at public/resume.pdf.');
  }
  await writeFile('public/resume.pdf', pdf, { flag: 'wx' });
}
