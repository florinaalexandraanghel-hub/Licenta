import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Login from "/src/Login.jsx";
import Register from "./Register.jsx";
import "./App.css";
import Welcome from "./Welcome.jsx";
import Traseu from "./Traseu.jsx";
import Profil from "./Profil.jsx";
import Harta from "./Harta.jsx";
import Votare from "./Votare/Votare.jsx";
import ForgotPassword from "./ForgotPassword/ForgotPassword.jsx"
import ResetPassword from "./ResetPassword/ResetPassword.jsx";
import { BackgroundProvider } from "./Background.jsx";


function App() {
  return (
    <BackgroundProvider>
       <Router>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/welcome" element={<Welcome />} />
        <Route path="/traseu" element={<Traseu />} />
        <Route path="/profil" element={<Profil />} />
        <Route path="/harta" element={<Harta />} />
        <Route path="/votare" element={<Votare />} />
      </Routes>
    </Router>
    </BackgroundProvider>
   
  );
}

export default App;
