import { useState } from "react";
import { HomeFooter } from "@/components/home/Footer";
import { ContactModal, type ContactModalTab } from "@/components/home/ContactModal";
import { LegalModal, type LegalDoc } from "@/components/home/LegalModal";
import { useAuthStore } from "@/store/authStore";

export function Footer() {
  const user = useAuthStore((s) => s.user);
  const [contactOpen, setContactOpen] = useState(false);
  const [contactTab, setContactTab] = useState<ContactModalTab>("contact");
  const [legalDoc, setLegalDoc] = useState<LegalDoc | null>(null);

  const openContact = (tab: ContactModalTab = "contact") => {
    setContactTab(tab);
    setContactOpen(true);
  };

  return (
    <>
      <HomeFooter
        onOpenContact={openContact}
        onOpenLegal={setLegalDoc}
        hasMobileTabBar={Boolean(user)}
      />
      <ContactModal
        isOpen={contactOpen}
        initialTab={contactTab}
        onClose={() => setContactOpen(false)}
      />
      <LegalModal doc={legalDoc} onClose={() => setLegalDoc(null)} />
    </>
  );
}
