import "./globals.css";
export const metadata={title:"RIVYZA",description:"Vive. Conecta. Transmite.",manifest:"/manifest.json",appleWebApp:{capable:true,title:"RIVYZA",statusBarStyle:"black-translucent"}};
export const viewport={width:"device-width",initialScale:1,viewportFit:"cover"};
export default function RootLayout({children}){return <html lang="es"><body>{children}</body></html>}
