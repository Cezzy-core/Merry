export function Snow() {
  return (
    <div className="snow-layer" aria-hidden="true">
      <span>✦</span>
      <span>·</span>
      <span>✧</span>
      <span>·</span>
      <span>✦</span>
      <span>·</span>
      <span>✧</span>
    </div>
  );
}

export function TreeIllustration({ className = "" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 160 190"
      role="img"
      aria-label="A little decorated Christmas tree"
      fill="none"
    >
      <path d="M80 10 54 54h17L43 91h23l-31 45h90l-31-45h23L89 54h17L80 10Z" fill="#23634f" />
      <path d="M71 136h18v34H71z" fill="#9b5b39" />
      <path d="M80 25v112" stroke="#f4cf77" strokeWidth="3" strokeDasharray="2 13" />
      <circle cx="58" cy="82" r="5" fill="#c94d55" />
      <circle cx="101" cy="105" r="5" fill="#f2c65d" />
      <circle cx="78" cy="120" r="5" fill="#c94d55" />
      <path d="m80 1 4 8 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1 4-8Z" fill="#e2b64a" />
    </svg>
  );
}

export function GiftIllustration({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 120 110" role="img" aria-label="A wrapped Christmas gift" fill="none">
      <path d="M19 48h82v53H19z" fill="#c94d55" />
      <path d="M13 36h94v20H13z" fill="#23634f" />
      <path d="M54 36h13v65H54z" fill="#f4cf77" />
      <path d="M60 36c-24 0-33-23-18-25 12-2 18 25 18 25Zm0 0c24 0 33-23 18-25-12-2-18 25-18 25Z" stroke="#f4cf77" strokeWidth="6" strokeLinecap="round" />
      <path d="M29 66h11M80 66h11" stroke="#ef9b8e" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function CandyCaneIllustration({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 100 130" role="img" aria-label="A peppermint candy cane" fill="none">
      <path d="M31 117V45a31 31 0 1 1 62 0v15H69V45a7 7 0 1 0-14 0v72H31Z" fill="#fffaf0" stroke="#c94d55" strokeWidth="7" strokeLinejoin="round" />
      <path d="m31 64 24-19m-24 43 24-19m-24 43 24-19M76 17l16 16M69 45h23M69 59h24" stroke="#c94d55" strokeWidth="8" />
    </svg>
  );
}

export function SnowmanIllustration({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 120 150" role="img" aria-label="A friendly little snowman" fill="none">
      <circle cx="60" cy="99" r="39" fill="#fff" stroke="#d7e8e2" strokeWidth="4" />
      <circle cx="60" cy="43" r="27" fill="#fff" stroke="#d7e8e2" strokeWidth="4" />
      <path d="M34 22h52L77 6H42l-8 16Z" fill="#23634f" />
      <circle cx="51" cy="41" r="3" fill="#3c4441" />
      <circle cx="69" cy="41" r="3" fill="#3c4441" />
      <path d="m58 48 13 5-13 5v-10Z" fill="#e99545" />
      <path d="M49 63c7 7 16 7 23 0" stroke="#c94d55" strokeWidth="3" strokeLinecap="round" />
      <path d="M37 78c13 11 33 11 46 0v14c-13 10-33 10-46 0V78Z" fill="#c94d55" />
      <circle cx="60" cy="99" r="3" fill="#23634f" />
      <circle cx="60" cy="114" r="3" fill="#23634f" />
      <circle cx="60" cy="129" r="3" fill="#23634f" />
    </svg>
  );
}
