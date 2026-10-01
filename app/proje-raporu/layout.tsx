import ProToolGate from "../../components/pro-tool-gate";
export const dynamic="force-dynamic";
export default function ReportLayout({children}:{children:React.ReactNode}){return <ProToolGate title="Ölçülü proje raporu">{children}</ProToolGate>}
