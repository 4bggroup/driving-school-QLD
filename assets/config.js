// Supply a private form endpoint here when the site is ready to accept enquiries.
// See README.md for the request format and expected response.
window.OPENLANE_CONFIG = {
  enquiryEndpoint: "",
  prices: {
    automatic: { single: 89, five: 419, ten: 799 },
    manual: { single: 95, five: 449, ten: 859 }
  },
  regions: {
    "brisbane": {
      name: "Brisbane",
      suburbs: ["Brisbane City", "Chermside", "Nundah", "Aspley", "Stafford", "Carindale", "Coorparoo", "Indooroopilly", "Mount Gravatt", "Sunnybank", "Toowong", "Wynnum"]
    },
    "logan": {
      name: "Logan",
      suburbs: ["Logan Central", "Springwood", "Daisy Hill", "Shailer Park", "Loganholme", "Beenleigh", "Browns Plains", "Underwood", "Marsden", "Waterford"]
    },
    "gold-coast": {
      name: "Gold Coast",
      suburbs: ["Southport", "Robina", "Nerang", "Helensvale", "Coomera", "Burleigh Heads", "Palm Beach", "Broadbeach", "Varsity Lakes", "Surfers Paradise"]
    }
  }
};
