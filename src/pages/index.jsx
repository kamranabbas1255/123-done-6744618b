import Layout from "./Layout.jsx";

import AIChat from "./AIChat";

import Calendar from "./Calendar";

import Capture from "./Capture";

import Home from "./Home";

import Inbox from "./Inbox";

import Review from "./Review";

import Search from "./Search";

import Settings from "./Settings";

import Sprint from "./Sprint";

import Tasks from "./Tasks";

import { BrowserRouter as Router, Route, Routes, useLocation } from 'react-router-dom';

const PAGES = {
    
    AIChat: AIChat,
    
    Calendar: Calendar,
    
    Capture: Capture,
    
    Home: Home,
    
    Inbox: Inbox,
    
    Review: Review,
    
    Search: Search,
    
    Settings: Settings,
    
    Sprint: Sprint,
    
    Tasks: Tasks,
    
}

function _getCurrentPage(url) {
    if (url.endsWith('/')) {
        url = url.slice(0, -1);
    }
    let urlLastPart = url.split('/').pop();
    if (urlLastPart.includes('?')) {
        urlLastPart = urlLastPart.split('?')[0];
    }

    const pageName = Object.keys(PAGES).find(page => page.toLowerCase() === urlLastPart.toLowerCase());
    return pageName || Object.keys(PAGES)[0];
}

// Create a wrapper component that uses useLocation inside the Router context
function PagesContent() {
    const location = useLocation();
    const currentPage = _getCurrentPage(location.pathname);
    
    return (
        <Layout currentPageName={currentPage}>
            <Routes>            
                
                    <Route path="/" element={<AIChat />} />
                
                
                <Route path="/AIChat" element={<AIChat />} />
                
                <Route path="/Calendar" element={<Calendar />} />
                
                <Route path="/Capture" element={<Capture />} />
                
                <Route path="/Home" element={<Home />} />
                
                <Route path="/Inbox" element={<Inbox />} />
                
                <Route path="/Review" element={<Review />} />
                
                <Route path="/Search" element={<Search />} />
                
                <Route path="/Settings" element={<Settings />} />
                
                <Route path="/Sprint" element={<Sprint />} />
                
                <Route path="/Tasks" element={<Tasks />} />
                
            </Routes>
        </Layout>
    );
}

export default function Pages() {
    return (
        <Router>
            <PagesContent />
        </Router>
    );
}