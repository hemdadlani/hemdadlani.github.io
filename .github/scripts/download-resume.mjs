import { execFileSync } from 'node:child_process';
import { rename, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const token = process.env.RESUME_READ_TOKEN;
const sources = [];
if (token) {
  sources.push({
    name: 'GitHub',
    url: 'https://api.github.com/repos/hemdadlani/Resume/contents/public/resume.pdf?ref=main',
    headers: {
      Accept: 'application/vnd.github.raw+json',
      Authorization: `Bearer ${token}`,
    },
  });
}
sources.push({
  name: 'previous deployment',
  url: 'https://hemdadlani.github.io/resume.pdf',
});

async function downloadResume() {
  for (const { name, url, headers } of sources) {
    try {
      const response = await fetch(url, {
        headers,
        redirect: 'error',
        signal: AbortSignal.timeout(15000),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const pdf = Buffer.from(await response.arrayBuffer());
      if (!pdf.subarray(0, 5).equals(Buffer.from('%PDF-')) || !pdf.subarray(-1024).includes('%%EOF')) {
        throw new Error('Incomplete or invalid PDF');
      }
      execFileSync('pdfinfo', ['-'], {
        input: pdf,
        timeout: 10000,
        stdio: ['pipe', 'ignore', 'ignore'],
        env: { PATH: process.env.PATH },
      });
      const staged = join(process.env.RUNNER_TEMP || tmpdir(), `resume-${process.pid}.pdf`);
      await writeFile(staged, pdf, { flag: 'wx' });
      await rename(staged, 'public/resume.pdf');
      console.log(`Using résumé from ${name}.`);
      return;
    } catch (error) {
      console.log(`::warning::Résumé from ${name} unavailable (${error.message}).`);
    }
  }
  console.log('::notice::Building without a résumé.');
}

await downloadResume();
