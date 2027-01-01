import type { ReactNode } from "react";
import { Navbar } from "./Navbar";
import { BottomTabBar } from "./BottomTabBar";
import { Footer } from "./Footer";
import { ToastContainer } from "../common/ToastContainer";
import { ChatbotWidget } from "../ai/ChatbotWidget";

interface PageShellProps {
  children: ReactNode;
}

export function PageShell({ children }: PageShellProps) {
  return (
    <div className="flex min-h-screen min-w-[360px] flex-col bg-background text-ink dark:bg-ink dark:text-background">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 pb-10 sm:px-6 lg:px-8">
        {children}
      </main>
      <Footer />
      <BottomTabBar />
      <ChatbotWidget />
      <ToastContainer />
    </div>
  );
}
