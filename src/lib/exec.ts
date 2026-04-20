import { execa } from 'execa';

export async function commandExists(cmd: string): Promise<boolean> {
  try {
    const result = await execa('which', [cmd]);

    return !!result.stdout;
  } catch {
    return false;
  }
}

export async function runCommand(cmd: string, args: string[] = []): Promise<string> {
  const result = await execa(cmd, args);

  return result.stdout;
}
