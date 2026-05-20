/** Spotlight lamp hero accent */
export default function Lamp({ className = '' }: { className?: string }) {
  return (
    <div className={`lamp-wrap ${className}`}>
      <div className="lamp-container">
        <div className="lamp-line" /><div className="lamp-cone" />
      </div>
    </div>
  );
}
