-- Tag Teamwork 1.3: remember actual summoners across the duel, including graveyard cards.
local function install()
 if not (Duel.GetPlayersCount and Card.GetCardID and Duel.GetTurnCount) then return end
 if Duel.GetPlayersCount(0)~=2 or Duel.GetPlayersCount(1)~=2 or Duel.GetTurnCount()~=0 then return end
 local function seat_of(p)
  local offset = p==0 and (__tag_first_vote_starter_v1 or 0) or 0
  local turns=Duel.GetTurnCount(p)
  if turns==0 then return offset end
  return (turns - (p==0 and 1 or 0) + offset) % 2
 end
 __tag_teamwork_v14=__tag_teamwork_v14 or {}
 local s=__tag_teamwork_v14
 if s.backline then return end s.backline=true
 local flag=0x74616734
 local e=Effect.GlobalEffect() e:SetType(EFFECT_TYPE_FIELD|EFFECT_TYPE_CONTINUOUS) e:SetCode(EVENT_SSET)
 e:SetOperation(function(e,tp,eg) for c in eg:Iter() do if c:IsControler(0) and c:IsLocation(LOCATION_SZONE) then c:ResetFlagEffect(flag) c:RegisterFlagEffect(flag,RESET_EVENT|RESETS_STANDARD,0,1,seat_of(0)+1) end end end)
 Duel.RegisterEffect(e,0)
 local used=-1 local a=Effect.GlobalEffect() a:SetType(EFFECT_TYPE_FIELD|EFFECT_TYPE_CONTINUOUS) a:SetCode(EVENT_CHAINING)
 a:SetOperation(function(e,tp,eg,ep,ev,re,r,rp)
  if used==Duel.GetTurnCount() or rp~=0 or not re or not re:IsHasType(EFFECT_TYPE_ACTIVATE) then return end
  local c=re:GetHandler()
  if c and c:IsControler(0) and c:IsLocation(LOCATION_SZONE) and c:IsSpellTrap() and c:GetFlagEffectLabel(flag)==2-seat_of(0) then
   used=Duel.GetTurnCount() Relic.Flash() Duel.Recover(0,500,REASON_EFFECT)
  end
 end) Duel.RegisterEffect(a,0)
end
install()
