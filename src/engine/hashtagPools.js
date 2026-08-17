// Curated hashtag pools. Edit freely - these are grouped so the engine can mix
// location + property-type + brand tags without repeating itself every post.

module.exports = {
  brand: ["#FootprintRealEstate", "#FootprintGlobal", "#FPProperty"],
  location: [
    "#DubaiRealEstate", "#DubaiProperty", "#DubaiMarina", "#DowntownDubai",
    "#PalmJumeirah", "#BusinessBay", "#JVC", "#DubaiHills", "#EmaarProperties",
    "#DubaiInvestment", "#UAERealEstate", "#DubaiLiving",
  ],
  investment: [
    "#OffPlanDubai", "#RealEstateInvestment", "#PassiveIncome", "#ROI",
    "#PropertyInvestment", "#InvestInDubai", "#WealthBuilding", "#GoldenVisa",
  ],
  lifestyle: [
    "#LuxuryLiving", "#DreamHome", "#HomeSweetHome", "#InteriorDesign",
    "#WaterfrontLiving", "#SkylineViews",
  ],
  xCore: ["#DubaiRealEstate", "#FootprintRealEstate"],
  linkedinCore: ["#RealEstateInvestment", "#DubaiRealEstate", "#FootprintRealEstate"],
  tiktokCore: ["#DubaiRealEstate", "#PropertyTok", "#FootprintRealEstate"],
  snapCore: ["#DubaiRealEstate"],

  pick(pool, n) {
    return [...pool].sort(() => 0.5 - Math.random()).slice(0, n);
  },
};
