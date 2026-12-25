import './style.css';
export const metadata = {title:'CSE331 Signal Lab',description:'Interactive final revision for CSE331'};
export default function Layout({children}) {
  return <html lang="en"><body>{children}</body></html>;
}
