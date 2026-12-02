import type { Metadata } from 'next';
import './styles.css';

export const metadata: Metadata = { title:'SIGNAL | Investment Intelligence', description:'A research terminal for US equities across sectors.' };

export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
