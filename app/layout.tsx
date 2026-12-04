import type { Metadata } from 'next';
import '@fontsource/poppins/latin-400.css';
import '@fontsource/poppins/latin-500.css';
import '@fontsource/poppins/latin-600.css';
import '@fontsource/poppins/latin-700.css';
import './globals.css';
import { Nav, Footer } from '@/components/site/shared';
import { WeChatDialogHost } from '@/components/site/wechat';
export const metadata: Metadata = { title: {default:'D2A — Data to Actions',template:'%s | D2A'},description:'Practical data science, analytics, engineering and AI capabilities for teams building useful technology.',robots:{index:false,follow:false}, icons:{icon:[{url:'/favicon-32x32.png',sizes:'32x32',type:'image/png'},{url:'/d2a-favicon.svg',sizes:'any',type:'image/svg+xml'}],shortcut:'/favicon.ico',apple:[{url:'/apple-touch-icon.png',sizes:'180x180',type:'image/png'}]}};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body><a href="#main" className="skip-link">Skip to content</a><Nav/><main id="main">{children}</main><Footer/><WeChatDialogHost/></body></html>}
