import { execFileSync } from 'node:child_process'

/** Reads one file of a ZIP archive, which is what DOCX, ODT and EPUB documents are. */
export function readFromZip(archive: string, name: string): string {
  const script = 'import sys, zipfile; sys.stdout.buffer.write(zipfile.ZipFile(sys.argv[1]).read(sys.argv[2]))'
  return execFileSync('python3', ['-I', '-c', script, archive, name]).toString('utf8')
}
