import styles from "./loading.module.css";
export function Spinner() {
  return <span className={styles.spinner} aria-hidden="true" />;
}
