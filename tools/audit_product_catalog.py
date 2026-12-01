# -*- coding: utf-8 -*-
"""Audit du catalogue produits Hallam (forme reelle vs interface)."""
import re
import collections

p = r"C:\Users\Tresor\Documents\hallam\frontend\src\data\product-catalog.ts"
t = open(p, encoding="utf-8").read()

ids = re.findall(r'"id":\s*"([^"]*)"', t)
prices = re.findall(r'"price":\s*"([^"]*)"', t)
cats = collections.Counter(re.findall(r'"category":\s*"([^"]*)"', t))

print("entrees            :", len(ids))
print("id unique          :", len(set(ids)))
print("id non numerique   :", sum(1 for i in ids if not i.isdigit()))
print("price numerique    :", sum(1 for x in prices if x.isdigit()), "/", len(prices))
print("categories         :")
for c, n in cats.most_common():
    print("   %-16s %d" % (repr(c), n))
print("image_url          :", t.count('"image_url"'))
print("imageUrl           :", t.count('"imageUrl"'))
print("externalId         :", t.count('"externalId"'))
print("vipRequired        :", t.count('"vipRequired"'))
print()
print("interface :", re.search(r"export interface HallamProduct \{.*?\}", t, re.S).group(0))
