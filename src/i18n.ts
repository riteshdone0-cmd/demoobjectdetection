export type Lang = 'en' | 'mr'

const translations: Record<Lang, Record<string, string>> = {
  en: {
    'nav.home': 'Home',
    'nav.farms': 'Farms',
    'nav.dealers': 'Dealers',
    'nav.community': 'Community',
    'nav.alerts': 'Alerts',
    'nav.training': 'Training',
    'nav.ecommerce': 'E-Commerce',
    'nav.dashboard': 'Dashboard',
    'nav.chatbot': 'Chatbot',
    'nav.admin': 'Admin',

    'home.modulesTitle': 'Our Smart Poultry Services',
    'home.modulesSubtitle':
      'One platform for listing, alerts, training, and market access. Built for Indian poultry farmers.',
    'home.aboutTitle': 'About PashuMitra',
    'home.aboutParagraph1':
      'PashuMitra is an AgriTech platform designed to support Indian poultry farmers. Our vision is to bring digital transformation to rural farming—helping farmers list their farms, get disease alerts, connect with buyers, and access training—all in one place.',
    'home.aboutParagraph2':
      'We believe every farmer deserves smart tools: direct market access, real-time alerts, and a community that understands the challenges of poultry farming in India.',
    'home.benefitsTitle': 'Why Farmers Choose PashuMitra',
  },
  mr: {
    'nav.home': 'मुख्य पान',
    'nav.farms': 'फार्म यादी',
    'nav.dealers': 'डीलर / खरेदीदार',
    'nav.community': 'समुदाय मंच',
    'nav.alerts': 'रोग सूचना',
    'nav.training': 'प्रशिक्षण',
    'nav.ecommerce': 'ई-कॉमर्स',
    'nav.dashboard': 'डॅशबोर्ड',
    'nav.chatbot': 'चॅटबॉट',
    'nav.admin': 'ॲडमिन',

    'home.modulesTitle': 'आमच्या स्मार्ट कुक्कुटपालन सेवा',
    'home.modulesSubtitle':
      'यादी, रोग सूचना, प्रशिक्षण आणि बाजारपेठ – हे सर्व एका डिजिटल प्लॅटफॉर्मवर. खास भारतीय कुक्कुटपालकांसाठी.',
    'home.aboutTitle': 'पशुमित्र बद्दल',
    'home.aboutParagraph1':
      'पशुमित्र हा ग्रामीण भारतातील कुक्कुटपालकांसाठी तयार केलेला ॲग्रीटेक प्लॅटफॉर्म आहे. फार्म लिस्टिंग, रोग सूचना, खरेदीदारांशी संपर्क आणि प्रशिक्षण – हे सर्व एका जागी आणण्याचा आमचा प्रयत्न आहे.',
    'home.aboutParagraph2':
      'प्रत्येक शेतकऱ्याला स्मार्ट साधने हवीत – थेट बाजारपेठ, रिअल-टाइम सूचना आणि त्याची भाषा समजणारा समुदाय. त्यासाठीच पशुमित्र.',
    'home.benefitsTitle': 'शेतकरी पशुमित्र का निवडतात?',
  },
}

export function translate(lang: Lang, key: string): string {
  const dict = translations[lang] ?? translations.en
  return dict[key] ?? translations.en[key] ?? key
}

