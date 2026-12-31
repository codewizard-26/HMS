import styles from "./loading.module.css";

function Hostel() {
  return (
    <svg
      className={styles.hostel}
      viewBox="0 0 284 156"
      fill="none"
      aria-hidden="true"
    >
      <circle className={styles.sun} cx="175" cy="73" r="54" fill="#e1f3bd" />
      <g stroke="#96bcab" strokeWidth="1.5" strokeLinecap="round">
        <path d="M20 78h10q5-10 14-6 9-16 20 0h10M227 63h12q7-13 16 0h10" />
        <path d="M7 140h270m-221 7h71m21 0h30m9 0h36" />
      </g>
      <g
        className={styles.birds}
        stroke="#347463"
        strokeWidth="2"
        strokeLinecap="round"
      >
        <path d="M77 35q5 0 8 4 3-4 8-4m-34 14q4 0 6 3 2-3 6-3" />
      </g>
      <path
        d="M142 45V14"
        stroke="#113f36"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path d="M143 15q6-4 12-1t12 0v13q-6 3-12 0t-12 1Z" fill="#2a8166" />
      <path fill="#24725d" d="M67 70h150v70H67z" />
      <path fill="#0e463a" d="M63 65h158v7H63z" />
      <path fill="#185541" d="M67 100h150v4H67z" />
      <path fill="#113f36" d="M107 140V53l35-17 35 17v87Z" />
      <path
        d="m104 54 38-19 38 19"
        stroke="#113f36"
        strokeWidth="5"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <circle cx="142" cy="57" r="8" fill="#f6f7f5" />
      <path
        d="M142 52v5l4 2"
        stroke="#113f36"
        strokeLinecap="round"
        strokeWidth="1.8"
      />
      {[79, 118, 152, 191].map((x, index) => (
        <g key={x} transform={`translate(${x} 0)`}>
          <path fill="#84b9a1" d="M0 95V84a7 7 0 0 1 14 0v11Z" />
          <path
            className={styles.window}
            style={{ animationDelay: index * 0.35 + "s" }}
            fill="#dcff98"
            d="M0 95V84a7 7 0 0 1 14 0v11Z"
          />
        </g>
      ))}
      <path
        fill="#99c7aa"
        d="M79 130v-13a7 7 0 0 1 14 0v13zm112 0v-13a7 7 0 0 1 14 0v13Z"
      />
      <path fill="#d3f59c" d="M129 140v-20a13 13 0 0 1 26 0v20Z" />
      <path stroke="#113f36" strokeWidth="2" d="M142 108v32" />
      <path fill="#50896f" d="M117 140h50v-4h-50z" />
      <g fill="#6ba788">
        <rect x="36" y="87" width="21" height="39" rx="10.5" />
        <rect x="227" y="77" width="24" height="49" rx="12" />
      </g>
      <path
        stroke="#194f3e"
        strokeWidth="2.5"
        strokeLinecap="round"
        d="M46.5 139v-33m192.5 33V98"
      />
      <path
        fill="#32836a"
        d="M21 140a12 12 0 0 1 22-7 15 15 0 0 1 28 7zm192 0a14 14 0 0 1 26-7 13 13 0 0 1 24 7Z"
      />
    </svg>
  );
}

export function LoadingScreen() {
  return (
    <div role="status" className={styles.screen}>
      <div className={styles.brand}>
        <Hostel />
        <div className={styles.wordmark}>Haven</div>
        <p>Loading your workspace</p>
        <div aria-hidden="true" className={styles.track} />
      </div>
    </div>
  );
}
