export interface HomeReview {
  id: string;
  author: string;
  role: string;
  badge: "College Partner" | "Student Ambassador";
  institute: string;
  quote: string;
  rating: number;
  initials: string;
}

export const INITIAL_REVIEWS: HomeReview[] = [
  {
    id: "rev-1",
    author: "Dr. Ananya Sharma",
    role: "Dean of Student Affairs",
    badge: "College Partner",
    institute: "National Institute of Technology",
    quote:
      "SeniorSe has transformed how incoming freshers settle in—verified seniors pass on textbooks, cycles, and genuine campus guidance safely.",
    rating: 5,
    initials: "AS",
  },
  {
    id: "rev-2",
    author: "Rohan Verma",
    role: "Student Ambassador · B.Tech CSE",
    badge: "Student Ambassador",
    institute: "Delhi Technological University",
    quote:
      "Leading SeniorSe on our campus helped over 400 first-year students find affordable hostel essentials in their very first week.",
    rating: 5,
    initials: "RV",
  },
  {
    id: "rev-3",
    author: "Prof. Vikramaditya Nair",
    role: "Campus Sustainability Coordinator",
    badge: "College Partner",
    institute: "Vellore Institute of Technology",
    quote:
      "Instead of usable electronics and books going to waste every semester, students reuse them within a trusted, college-verified network.",
    rating: 5,
    initials: "VN",
  },
  {
    id: "rev-4",
    author: "Meera Krishnan",
    role: "Student Ambassador · MBA",
    badge: "Student Ambassador",
    institute: "Symbiosis Institute of Management",
    quote:
      "The college email verification keeps the community authentic. Zero spam, quick campus handoffs, and super friendly seniors.",
    rating: 5,
    initials: "MK",
  },
  {
    id: "rev-5",
    author: "Arjun Deshmukh",
    role: "Student Ambassador · Mechanical",
    badge: "Student Ambassador",
    institute: "COEP Technological University",
    quote:
      "Being a Student Ambassador gave me real leadership experience while making campus life easier and more affordable for juniors.",
    rating: 5,
    initials: "AD",
  },
  {
    id: "rev-6",
    author: "Dr. Kavita Iyer",
    role: "Hostel Warden & Faculty Advisor",
    badge: "College Partner",
    institute: "Birla Institute of Technology",
    quote:
      "Parents and students both feel confident knowing every listing comes from a verified student inside the same campus.",
    rating: 5,
    initials: "KI",
  },
];
