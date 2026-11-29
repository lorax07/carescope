import athena from "./appIcons/athena.png";
import box from "./appIcons/box.svg";
import dynamics from "./appIcons/dynamics.svg";
import entra from "./appIcons/entra.svg";
import epic from "./appIcons/epic.svg";
import gmail from "./appIcons/gmail.svg";
import hubspot from "./appIcons/hubspot.svg";
import m365 from "./appIcons/m365.svg";
import okta from "./appIcons/okta.svg";
import oracle from "./appIcons/oracle.svg";
import s3 from "./appIcons/s3.svg";
import salesforce from "./appIcons/salesforce.svg";
import sendgrid from "./appIcons/sendgrid.svg";
import sharepoint from "./appIcons/sharepoint.svg";
import slack from "./appIcons/slack.svg";
import teams from "./appIcons/teams.svg";
import twilio from "./appIcons/twilio.svg";

const MARKS: Record<string, { src: string; wide?: boolean }> = {
  slack: { src: slack },
  teams: { src: teams },
  twilio: { src: twilio },
  salesforce: { src: salesforce },
  hubspot: { src: hubspot },
  dynamics: { src: dynamics },
  m365: { src: m365 },
  gmail: { src: gmail },
  sendgrid: { src: sendgrid },
  epic: { src: epic, wide: true },
  "oracle-health": { src: oracle },
  athena: { src: athena },
  sharepoint: { src: sharepoint },
  box: { src: box },
  s3: { src: s3 },
  okta: { src: okta },
  entra: { src: entra },
};

export function AppMark({ id }: { id: string }) {
  const mark = MARKS[id];
  if (!mark) return null;
  return <img className={mark.wide ? "connect-catalog-mark is-wide" : "connect-catalog-mark"} src={mark.src} alt="" />;
}
