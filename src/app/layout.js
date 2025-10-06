import "./globals.css";
import Dashboard from "./Dashboard/page";
import { Electrolize, Nunito, Nunito_Sans, Parkinsans, Poppins, Roboto, Space_Grotesk} from 'next/font/google';
// import { Provider } from 'react-redux';
import ReduxProvider from "./redux/ReduxProvider";


const roboto = Roboto({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-roboto",
});
const poppins = Poppins({ subsets: ['latin'], weight: ['700'], variable: '--font-poppins' });


export const metadata = {
  title: "Reqtra | Api Testing Tool",
  description: "API testing tool",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={`${roboto.variable} ${poppins.variable}`}>
        <ReduxProvider>
          <Dashboard />
          {children}
        </ ReduxProvider>
      </body>
    </html>
  );
}
