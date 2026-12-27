-- Tag Teamwork 1.2: deterministic four-seat effects; no network or save mutation.
local function install()
 if not (Duel.GetPlayersCount and Duel.GetCardFromCardID and Card.GetCardID and Duel.GetTurnCount) then return end
 if Duel.GetPlayersCount(0)~=2 or Duel.GetPlayersCount(1)~=2 or Duel.GetTurnCount()~=0 then return end
 local function seat_of(p)
  local offset = p==0 and (__tag_first_vote_starter_v1 or 0) or 0
  local turns=Duel.GetTurnCount(p)
  if turns==0 then return offset end
  return (turns - (p==0 and 1 or 0) + offset) % 2
 end
 __tag_teamwork_v12_installed=__tag_teamwork_v12_installed or {}
 local installed=__tag_teamwork_v12_installed
 local summon_flag=0x74616732
 if not installed.tracker then
  installed.tracker=true
  local e=Effect.GlobalEffect() e:SetType(EFFECT_TYPE_FIELD|EFFECT_TYPE_CONTINUOUS) e:SetCode(EVENT_SUMMON_SUCCESS)
  e:SetOperation(function(e,tp,eg) for c in eg:Iter() do if c:IsControler(0) and c:GetSummonPlayer()==0 and c:IsFaceup() then c:ResetFlagEffect(summon_flag) c:RegisterFlagEffect(summon_flag,RESET_EVENT|RESETS_STANDARD|RESET_OVERLAY,0,1,seat_of(0)+1) end end end)
  Duel.RegisterEffect(e,0) local sp=e:Clone() sp:SetCode(EVENT_SPSUMMON_SUCCESS) Duel.RegisterEffect(sp,0) local flip=e:Clone() flip:SetCode(EVENT_FLIP_SUMMON_SUCCESS) Duel.RegisterEffect(flip,0)
 end
 local function partner_summon(c) return c:GetFlagEffectLabel(summon_flag)==(2-seat_of(0)) and c:IsControler(0) and c:IsFaceup() end
 if not installed.cover then
  installed.cover=true local used=false
  local function saved(c,r) return partner_summon(c) and c:IsLocation(LOCATION_MZONE) and r&(REASON_BATTLE|REASON_EFFECT)~=0 and not c:IsReason(REASON_REPLACE) end
  local e=Effect.GlobalEffect() e:SetType(EFFECT_TYPE_FIELD|EFFECT_TYPE_CONTINUOUS) e:SetCode(EFFECT_DESTROY_REPLACE)
  e:SetTarget(function(e,tp,eg,ep,ev,re,r,rp,chk) local g=eg:Filter(saved,nil,r) if chk==0 then return not used and #g>0 end if used or #g==0 then return false end used=true e:SetLabelObject(g:GetFirst()) Relic.Flash() return true end)
  e:SetValue(function(e,c) return c==e:GetLabelObject() end) Duel.RegisterEffect(e,0)
 end
 if not installed.momentum then
  installed.momentum=true
  local e=Effect.GlobalEffect() e:SetType(EFFECT_TYPE_FIELD|EFFECT_TYPE_CONTINUOUS) e:SetCode(EVENT_BATTLE_DESTROYING)
  e:SetOperation(function(e,tp,eg) for c in eg:Iter() do if partner_summon(c) and c:IsStatus(STATUS_OPPO_BATTLE) then Relic.Flash() Duel.Recover(0,300,REASON_EFFECT) end end end) Duel.RegisterEffect(e,0)
 end
end
install()
