import type { NativeRouteProps } from './registry';
import { Section, inline } from '../Layout';
import { SiteHeader, SiteFooter, Text } from '../site/SiteChrome';
import { uiStringsFor } from '@/lib/ui-strings';
import styles from './AboutPage.module.css';

export default function AboutPage({ config, content, route }: NativeRouteProps) {
  const t = uiStringsFor(config.language);
  return (
    <>
      <SiteHeader config={config} path={route.path} />
      <main id="main" className="inside">
        <header className="paperTitle">
          <h1>{content.h1}</h1>
          <Text value={content.heroText} />
        </header>
        {content.sections.map(section => (
          <Section key={section.id} id={section.id} title={section.title} className="paperPart">
            {section.body}
            {section.items && (
              <dl className={styles.rows}>
                {section.items.map(item => (
                  <div key={item.title} className={styles.row}>
                    <dt>{inline(item.title)}</dt>
                    <dd>{inline(item.body)}</dd>
                  </div>
                ))}
              </dl>
            )}
            {section.steps && (
              <ol className={styles.checks}>
                {section.steps.map(step => (
                  <li key={step.title}>
                    <strong>{step.title}</strong>{' '}{inline(step.body)}
                  </li>
                ))}
              </ol>
            )}
          </Section>
        ))}
        <p className="returnLink"><a href="/">{t.returnTool}</a></p>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
