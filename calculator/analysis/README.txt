PRICE METHOD TESTS (saved from the Guide 10 work)
=================================================
Data: data.json = the 13 styles and their catalogue prices, exported from ../calc.js.
      The prices were checked against the 13 price slides of the Varthagam Price Catalogue 2026.

Run (Python 3 with numpy, scipy and matplotlib):
  python3 methods.py     tests about 18 estimation methods by hiding prices and predicting them
  python3 extra.py       tests combined and pooled methods, shows factor spread per fabric
  python3 final.py       tests the final round factors (1.2, 1.4, 1.5), bootstrap, guesses for unlisted styles; writes chart.json
  python3 draw_chart.py ../../docs/price-chart.png     redraws the chart image

Result in one line: price = cotton price x factor (Bamboo/Organic/Tencel 1.2, Australian 1.4, Supima 1.5)
misses by about 4% on average and 12% at worst. See Guide 10, lessons 10-5 and 10-6, in the hub.
