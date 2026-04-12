import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="w-full border-t border-border py-4 px-4 mt-auto">
      <div className="max-w-5xl mx-auto flex items-center justify-center gap-4 text-xs text-muted-foreground">
        <Link to="/terms" className="hover:text-foreground transition-colors">Terms of Service</Link>
        <span>·</span>
        <Link to="/rules" className="hover:text-foreground transition-colors">Site Rules</Link>
      </div>
    </footer>
  );
}
