import test from 'node:test';
import assert from 'node:assert/strict';
import { reviewProjectImport } from '../../shared/project-import-review.mjs';
const fixture = {
  "schema_version": "1.0",
  "project": {
    "name": "Test",
    "source_file": "sample.pdf",
    "source_pages": 3,
    "hero": "assets/building.webp"
  },
  "unit_types": [
    {
      "type_id": "A",
      "rooms": "3+1",
      "net_m2": 100,
      "total_m2": 110,
      "source_page": 2,
      "price": null,
      "currency": null,
      "availability": "unknown",
      "plans": [
        {
          "floor": 1,
          "net_m2": 100,
          "total_m2": 110,
          "image": "assets/a.webp",
          "source_page": 2
        }
      ]
    }
  ],
  "proposed_inventory": [
    {
      "unit_id": "A1",
      "type_id": "A",
      "floor": 1,
      "levels": [
        1
      ],
      "rooms": "3+1",
      "net_m2": 100,
      "total_m2": 110,
      "price": null,
      "currency": null,
      "availability": "unknown",
      "id_is_proposed": true,
      "floor_assignment_inferred": false,
      "source_page": 2
    }
  ],
  "floor_templates": [
    {
      "floor": 1,
      "image": "assets/floor.webp",
      "key_image": "assets/key.webp",
      "reported_floor_area_m2": 120,
      "sum_unit_total_m2": 110,
      "floor_less_sum_unit_total_m2": 10,
      "source_page": 1
    }
  ],
  "payment_plans": [
    {
      "name": "Plan",
      "source_page": 3,
      "milestones": [
        {
          "label": "Signing",
          "percent": 75
        },
        {
          "label": "Handover",
          "percent": 25
        }
      ]
    }
  ],
  "assumptions": [
    "Review required"
  ]
};
test('valid manifest remains publication blocked',()=>{const result=reviewProjectImport(fixture);assert.equal(result.units.length,1);assert.equal(result.publication,'blocked');});
const mutations=[d=>d.proposed_inventory.push({...d.proposed_inventory[0]}),
d=>d.proposed_inventory[0].availability="available",
d=>d.proposed_inventory[0].price=100,
d=>d.payment_plans[0].milestones[0].percent=50,
d=>d.unit_types[0].plans[0].image="assets/../a.webp",
d=>d.proposed_inventory[0].levels=[1,2],
d=>d.floor_templates[0].floor_less_sum_unit_total_m2=9,
d=>d.proposed_inventory[0].source_page=4,
d=>d.unit_types[0].plans[0].net_m2=99];
for (const [i,mutate] of mutations.entries()) test('reject invalid manifest '+(i+1),()=>{const d=structuredClone(fixture);mutate(d);assert.throws(()=>reviewProjectImport(d));});

test('reject internally consistent audit with false unit sum',()=>{const d=structuredClone(fixture);d.floor_templates[0].sum_unit_total_m2=111;d.floor_templates[0].floor_less_sum_unit_total_m2=9;assert.throws(()=>reviewProjectImport(d));});
